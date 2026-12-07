//! Offline, single-level KTX2 encoder for Kurot's premultiplied WebGL pipeline.
use ctt_astcenc::{bindings::astcenc_image, config_init, Context, Flags, Preset, Profile, Swizzle};
use std::io::Cursor;

type Result<T> = std::result::Result<T, String>;

pub struct Page {
    pub width: u32,
    pub height: u32,
    pub ktx: Vec<u8>,
    /// Decoded premultiplied pixels, allocated only for inspection.
    pub preview: Option<Vec<u8>>,
}

pub fn encode(png: &[u8], block: u32, preview: bool) -> Result<Page> {
    let vk = match block {
        4 => 157,
        5 => 161,
        6 => 165,
        _ => return Err("ASTC requires square blocks of 4, 5 or 6".into()),
    };
    let mut decoder = png::Decoder::new(Cursor::new(png));
    decoder.set_transformations(png::Transformations::normalize_to_color8());
    decoder.set_limits(png::Limits { bytes: 320 << 20 });
    let mut reader = decoder.read_info().map_err(err)?;
    let (w, h) = reader.info().size();
    // Match the editor's 8-bit byte-domain reference. Silently discarding an
    // embedded profile or high precision would change the fallback comparison.
    if reader.info().icc_profile.is_some() || reader.info().bit_depth == png::BitDepth::Sixteen {
        return Err(
            "Convert the source to 8-bit sRGB without an embedded ICC profile first".into(),
        );
    }
    if w > 8192 || h > 8192 || w * h > 33554432 || reader.info().animation_control.is_some() {
        return Err("Unsupported GPU page dimensions or animated PNG".into());
    }
    let mut data = vec![0; reader.output_buffer_size().ok_or("Invalid PNG size")?];
    let info = reader.next_frame(&mut data).map_err(err)?;
    let mut rgba = Vec::with_capacity((w * h * 4) as usize);
    for pixel in data.chunks_exact(info.color_type.samples()) {
        let (r, g, b, a) = match *pixel {
            [v] => (v, v, v, 255),
            [v, a] => (v, v, v, a),
            [r, g, b] => (r, g, b, 255),
            [r, g, b, a] => (r, g, b, a),
            _ => return Err("Unsupported PNG".into()),
        };
        // Compressed uploads bypass UNPACK_PREMULTIPLY_ALPHA_WEBGL.
        let pm = |v: u8| ((v as u16 * a as u16 + 127) / 255) as u8;
        rgba.extend_from_slice(&[pm(r), pm(g), pm(b), a]);
    }
    drop(data);
    if rgba.len() != (w * h * 4) as usize {
        return Err("Incomplete PNG".into());
    }
    let config = config_init(
        Profile::Ldr,
        block,
        block,
        1,
        Preset::Medium,
        Flags::empty(),
    )
    .map_err(err)?;
    let mut context = Context::new(&config).map_err(err)?;
    // astcenc borrows a table of slice pointers for the duration of each call.
    let mut plane = rgba.as_mut_ptr().cast();
    let mut image = astcenc_image {
        dim_x: w,
        dim_y: h,
        dim_z: 1,
        data_type: ctt_astcenc::bindings::astcenc_type_ASTCENC_TYPE_U8,
        data: &mut plane,
    };
    let mut blocks = vec![0; (w.div_ceil(block) * h.div_ceil(block) * 16) as usize];
    context
        .compress(&mut image, Swizzle::IDENTITY, &mut blocks)
        .map_err(err)?;
    if preview {
        context
            .decompress(&blocks, &mut image, Swizzle::IDENTITY)
            .map_err(err)?;
    }
    let ktx = container(w, h, block as u8, vk, &blocks)?;
    Ok(Page {
        width: w,
        height: h,
        ktx,
        preview: preview.then_some(rgba),
    })
}

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

fn container(w: u32, h: u32, block: u8, vk: u32, blocks: &[u8]) -> Result<Vec<u8>> {
    let mut encoder = zstd::stream::Encoder::new(Vec::new(), 6).map_err(err)?;
    encoder.include_checksum(true).map_err(err)?;
    encoder
        .set_pledged_src_size(Some(blocks.len() as u64))
        .map_err(err)?;
    std::io::Write::write_all(&mut encoder, blocks).map_err(err)?;
    let payload = encoder.finish().map_err(err)?;
    let writer = b"KTXwriter\0Kurot Atlas\0";
    let kv_len = 4 + writer.len().next_multiple_of(4);
    let offset = 148 + kv_len;
    let mut out = b"\xabKTX 20\xbb\r\n\x1a\n".to_vec();
    // Header, one level index, then a 44-byte Khronos basic data descriptor.
    for v in [
        vk,
        1,
        w,
        h,
        0,
        0,
        1,
        1,
        2,
        104,
        44,
        148,
        kv_len as u32,
        0,
        0,
        0,
        0,
    ] {
        out.extend(v.to_le_bytes());
    }
    for v in [offset as u64, payload.len() as u64, blocks.len() as u64] {
        out.extend(v.to_le_bytes());
    }
    // ASTC, BT.709 primaries, linear UNORM sampling, premultiplied alpha.
    out.extend([
        44,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        2,
        0,
        40,
        0,
        162,
        1,
        1,
        1,
        block - 1,
        block - 1,
        0,
        0,
        16,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
    ]);
    out.extend([0, 0, 127, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 255, 255, 255]);
    out.extend((writer.len() as u32).to_le_bytes());
    out.extend(writer);
    out.resize(offset, 0);
    out.extend(payload);
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn partial_blocks_and_premultiplied_alpha() {
        let mut png = Vec::new();
        {
            let mut encoder = png::Encoder::new(&mut png, 7, 5);
            encoder.set_color(png::ColorType::Rgba);
            encoder.set_depth(png::BitDepth::Eight);
            encoder
                .write_header()
                .unwrap()
                .write_image_data(&[200, 100, 50, 128].repeat(35))
                .unwrap();
        }
        for b in [4, 5, 6] {
            let page = encode(&png, b, true).unwrap();
            assert_eq!(&page.preview.unwrap()[..4], &[100, 50, 25, 128]);
            let offset = u64::from_le_bytes(page.ktx[80..88].try_into().unwrap()) as usize;
            let blocks = zstd::decode_all(&page.ktx[offset..]).unwrap();
            assert_eq!(
                blocks.len(),
                (7u32.div_ceil(b) * 5u32.div_ceil(b) * 16) as usize
            );
            assert_eq!(page.ktx[119], 1);
        }
        assert!(encode(&png, 3, false).is_err());
        assert!(encode(&[], 4, false).is_err());
    }
}
