Talking Head – Saren

ThreeD-Avatar is a 3D Talking Head Avatar project built using Three.js and a custom TalkingHead library.
It renders a 3D avatar (Saren) with real-time speech and lip-sync support in the browser.

📁 Project Structure
THREED-AVATAR-MAIN
│
├── public/
│   └── models/
│       └── SerenNew.glb
│
├── src/
│   └── TalkingHead/
│       ├── build/
│       ├── Avatar3D.js
│       ├── index.js
│       ├── talkinghead.mjs
│       ├── lipsync-en.mjs
│       ├── lipsync-fi.mjs
│       ├── lipsync-lt.mjs
│       ├── package.json
│       ├── talkinghead-seren-2.0.0.tgz
│       └── talkinghead-1.0.0.tgz
│
├── index.html
├── rollup.config.js
├── package.json
├── package-lock.json
└── README.md

⚙️ Prerequisites

Node.js v16 or later

npm

Verify installation:

node -v
npm -v

📦 Install Dependencies

From the main project folder:

npm install

🚀 Run the Project (Development)
Build TalkingHead Library
npx rollup -c


This generates the build output inside:

src/TalkingHead/build

Serve the Application
npx serve .


Open in browser:

http://localhost:3000

🏗️ Production Build

From the main folder:

npm run build

📦 Create TalkingHead Package (.tgz)

To package the TalkingHead library:

cd src/TalkingHead
npm pack


This creates:

talkinghead-seren-2.0.0.tgz

⭐ Using the TalkingHead Package via .tgz File (Recommended)

This method is ideal for private sharing, offline usage, or internal projects.

Step 1: Generate the .tgz File
cd /Users/diyachheble/Desktop/ThreeD-Avatar-main copy/src/TalkingHead
npm pack



Step 2: Install the Package Using File Path
npm install /path/to/talkinghead-seren-2.0.0.tgz



📥 Importing the Library

After installation:

import { TalkingHead } from "talkinghead";

