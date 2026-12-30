# InterviewMate AI

One Next.js App Router application. The nine screens under app/ use the JSX components in src/. The Node route handler in app/api/[...path]/route.js dispatches to local modules under server/. MongoDB holds user data, expiring sessions and cache entries. No separate ports, proxy, Redis instance or container required.

## Windows PowerShell

Use Node 24 and run these commands in the folder containing package.json.

    Copy-Item .env.example .env.local
    notepad .env.local
    npm ci
    npm run dev

Fill in .env.local before starting. Visit http://localhost:3000. For a production check stop dev, run npm run build and then npm start. In another terminal run node smoke.mjs.

## Configuration

- MONGODB_URL should include a database name. Use a staging Atlas database first. Billing needs transaction support (replica set). Allow your host to connect. If the old services used separate databases, consolidate their collections with backups first. This archive does not transfer data. Existing users must log in again.
- NEXT_PUBLIC_FIREBASE_APIKEY is the web key for the existing interviewmateai-e2d0b project. Enable Google login and authorize localhost and your deployed hostname in Firebase Authentication. Firebase Admin verifies ID tokens against that project ID. No service account JSON is bundled. If changing projects update src/utils/firebase.js and server/auth/configs/firebase.js together.
- GROQ_API_KEY powers resume analysis, interviews and roadmaps. Check model access for openai/gpt-oss-120b. YOUTUBE_API_KEY is for roadmap video search.
- For checkout, set RAZORPAY_KEY_ID to the test key ID. The server returns the public ID with each order. NEXT_PUBLIC_RAZORPAY_KEY_ID is optional for older setups. Keep RAZORPAY_KEY_SECRET server-only. Enable automatic capture. Use test payments first. Credits require captured payment and a successful verification callback. Reconcile any interrupted checkouts manually before accepting live payments.
- Rebuild whenever a NEXT_PUBLIC_ value changes. Never commit .env.local.

## Single Render web service

Push the extracted folder contents to a new private repository. Choose Node runtime, Node 24, build command npm ci && npm run build, start command npm start, health path /api/health. Add environment values before building. Next reads PORT automatically. Use HTTPS. The health endpoint checks process availability only. Set upload and execution limits to accommodate PDFs up to 20 MB and long AI requests.

## Acceptance checks

Sign in, reload dashboard, upload a text PDF, download a built resume, start and finish an interview, reopen the report, generate and revisit a roadmap, try test checkout, then log out. Check microphone permissions in a browser supporting webkitSpeechRecognition. Verify balances after each action. AI requests reserve coins and refund on handled failures. A process crash can interrupt refunds. PDF print cancellation can still cost coins. Check database records before launch.

## Interview audio and troubleshooting

Select Start with audio or Text only. After the question, tap the mic and allow site access on HTTPS or localhost. Stop & transcribe sends your clip to the signed-in server, then to Groq Whisper using GROQ_API_KEY. Provider usage may incur charges. The server does not save an audio file. Submitted answer text is stored with the interview. Review the transcript and edit before submitting. There is no live dictation. Use Discard clip before stopping to cancel. A clip is also sent automatically at 3 minutes or question timeout. At timeout with active audio, review and submit manually. A failed clip stays in tab memory for Retry clip until discarded or the page closes. Leaving the tab during recording discards unfinished audio. Keep the tab visible. Typed answers remain available.

Use the updated client and server together. Use the same .env.local as the previous version and verify the Groq project has access to whisper-large-v3-turbo. No browser speech recognition service is required. AI playback still uses browser speech synthesis. The upload limit is 4 MiB. Per-process limit is 12 clips per user per minute. Test with a short phrase before a full session.

Keep your existing .env.local in the project root. Install in a new directory to avoid stale .next files. Webpack is still used for both npm run dev and npm run build.

Optional browser regression checks use Python Playwright with Chromium. Run pip install playwright and python -m playwright install chromium, then start the production server and run python tests/check.py and python tests/timeout.py. Set TEST_URL if using a different local port. These checks simulate the API, speech events and camera. They do not contact live accounts or test real audio quality.

## Additional verification

Run node tests/modules.mjs and node tests/transcribe.mjs to exercise local fixtures. The tests replace database and provider calls in the test process. Run python tests/pages.py against the local production server for a responsive page check at 320, 390, 820 and 1366 pixels. This does not verify real credentials, network timing, microphone hardware, account permissions, or real payments.

The scorer processes up to 30,000 extracted characters. Image-only PDFs need OCR before upload. The transcript is editable. Interrupted verification and timeouts should be checked against database and payment-provider records before retrying charges. The report now includes the last answer's feedback for new interviews. Existing saved reports are unchanged.

## Checkout diagnostics

Buy Now loads the Razorpay script on demand. A blocked script should show a message and allow retry. If the server rejects credentials, confirm the same test account supplied both RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. Restart the app after editing .env.local. Never expose your secret in a NEXT_PUBLIC variable. Use only test mode during validation. If the payment may have gone through, do not retry the charge. Verify the order in Razorpay first.

Run node tests/orders.mjs for simulated order creation. With a local server running use python tests/checkout.py for simulated browser checkout. Neither test makes a payment.
