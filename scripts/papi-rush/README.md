# Papi Rush Express

From this directory install three@0.180.0 and esbuild, then run
`node build.cjs` and `python3 engine.py`. Copy rush.html to
ingilizce/papi-rush/index.html and engine.js to supabase/functions/papi-rush/engine.js.
Keep the 90 Hz simulation and server replay in sync. The server validates a
student portal session, the stage seed and elapsed time before awarding a run.
The in-game wallet is separate from DijiMedu gold.

For the 20-route replay comparison install playwright and @sparticuz/chromium,
then run `node qa.cjs` on Linux with a working fontconfig setup.
