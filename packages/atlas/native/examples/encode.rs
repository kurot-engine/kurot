//! Offline verification adapter. Optional last path receives raw decoded PMA RGBA8.
fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<_> = std::env::args().collect();
    if !(4..=5).contains(&args.len()) {
        return Err("encode input.png block output.ktx2 [preview.rgba]".into());
    }
    let page =
        kurot_atlas_gpu::encode(&std::fs::read(&args[1])?, args[2].parse()?, args.len() == 5)?;
    std::fs::write(&args[3], page.ktx)?;
    if let Some(pixels) = page.preview {
        std::fs::write(&args[4], pixels)?;
    }
    Ok(())
}
