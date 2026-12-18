# frameRate

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
get frameRate(): number;
```

Requested rendered frame rate in frames per second, initially 30 for a
standalone ticker. createPlayer() normally sets the shared rate to 60.
Scheduled frames use elapsed time and cap at 60, including on high-refresh
displays. Explicit render requests can draw between scheduled frames.
