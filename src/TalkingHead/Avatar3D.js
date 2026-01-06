import { TalkingHead } from "./talkinghead.mjs"
import * as THREE from 'three';

export class AvatarAssistant {
    constructor({
        avatarBaseURL = "http://localhost:8000",
        modelURL = "https://models.readyplayer.me/64bfa15f0e72c63d7c3934a6.glb?morphTargets=ARKit,Oculus+Visemes,mouthOpen,mouthSmile,eyesClosed,eyesLookUp,eyesLookDown&textureSizeLimit=1024&textureFormat=png",
        defaultElement = false,
        responseElement = null,
        cloudElement = null,
        deepgramApiKey = null, 
        enableTextInput = true,   
        enableClickToTalk = true,    
        onListeningStart = () => {},
        onListening = () => {},
        onListeningStop = () => {},
        onSpeakingStart = () => {},
        onSpeaking = () => {},
        onSpeakingStop = () => {}
    }) {
        this.head = null;
        this.audio = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        this.selectedObject = null;
        this.isListening = false;
        this.isSpeaking = false;
        this.nodeLoad = null;
        this.transcript = '';
        this.currentSlideContext = '';
        this.avatarBaseURL = avatarBaseURL;
        
        this.modelURL = modelURL;
        this.defaultElement = defaultElement;
        this.cloudElement = cloudElement;
        this.responseElement = responseElement;
        this.deepgramApiKey = deepgramApiKey;
        this.enableTextInput = enableTextInput;        // ✅ NEW
        this.enableClickToTalk = enableClickToTalk;    // ✅ NEW
        
        this.textInput = null;     // ✅ NEW
        this.speakBtn = null;      // ✅ NEW
        
        this.onListening = onListening;
        this.onListeningStart = onListeningStart;
        this.onListeningStop = onListeningStop;
        this.onSpeaking = onSpeaking;
        this.onSpeakingStart = onSpeakingStart;
        this.onSpeakingStop = onSpeakingStop;

        console.log('📦 Using model URL:', this.modelURL);

        if (!this.deepgramApiKey) {
            console.warn('⚠️ Warning: No Deepgram API key provided.');
        }
    }

    initRaycaster(camera, scene) {
        window.addEventListener('click', (event) => this.onMouseClick(event, camera, scene), false);
    }

    onMouseClick(event, camera, scene) {
        console.log("mouseClick");
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        this.checkIntersection(camera, scene);
    }

    checkIntersection(camera, scene) {
        this.raycaster.setFromCamera(this.mouse, camera);
        let intersects = this.raycaster.intersectObjects(scene.children, true);

        if (intersects.length > 0) {
            this.listen();
        } else {
            this.selectedObject = null;
        }
    }

    listen() {
        if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            recognition.interimResults = true;

            if (!this.isListening && !this.isSpeaking) {
                console.log('Listening triggered');
                
                this.showListeningGesture();
                
                recognition.start();
                this.onListeningStart();
                this.transcript = '';
                this.isListening = true;
                this.showListeningCloud();

                recognition.addEventListener('result', e => {
                    this.transcript = Array.from(e.results)
                        .map(result => result[0])
                        .map(result => result.transcript)
                        .join('');
                    this.onListening(this.transcript);
                    this.updateListeningCloud(this.transcript);
                });
            }

            recognition.onspeechend = async () => {
                recognition.stop();
                this.isListening = false;
                this.onListeningStop();
                
                this.stopListeningGesture();
                
                setTimeout(() => {
                    this.hideListeningCloud();
                }, 2000);

                const text = await this.callGPT4o(this.transcript);
                if (text != null) {
                    this.speakText(text);
                }
            }
        } else {
            this.isListening = false;
            console.log("Speech recognition not supported");
        }
    }

    showListeningGesture() {
        if (!this.head) return;
        
        this.head.animQueue.push(this.head.animFactory({
            name: 'listening-pose',
            dt: [500, 2000],
            vs: {
                headRotateZ: [0.15],
                headRotateX: [0.05],
                eyesRotateY: [-0.3],
                browInnerUp: [0.4],
                gesture: [['handup', 3, false], null]
            }
        }));
    }

    stopListeningGesture() {
        if (!this.head) return;
        
        this.head.animQueue.push(this.head.animFactory({
            name: 'listening-stop',
            dt: [500],
            vs: {
                headRotateZ: [0],
                headRotateX: [0],
                eyesRotateY: [0],
                browInnerUp: [0],
                gesture: [[null], null]
            }
        }));
    }

    showListeningCloud() {
        if (this.cloudElement != null || !this.defaultElement) return;

        this.cloudElement = document.createElement('div');
        this.cloudElement.id = 'listening-cloud';
        this.cloudElement.textContent = 'Listening....';
        this.cloudElement.style.fontStyle = 'bold';
        document.body.appendChild(this.cloudElement);
    }

    updateListeningCloud(text) {
        if (this.cloudElement != null && this.defaultElement) {
            this.cloudElement.textContent = text ? text : 'No speech detected';
        }
    }

    hideListeningCloud() {
        if (this.cloudElement != null && this.defaultElement) {
            this.cloudElement.remove();
        }
        this.cloudElement = null;
    }

    async callGPT4o(prompt) {
        console.log("User said:", prompt);
        let fakeResponse = "Hello! You said: " + prompt + ". I'm talking directly with Deepgram now! 🎤";
        
        if (prompt.toLowerCase().includes("hello")) {
            fakeResponse = "Hi there! Nice to meet you! 😊";
        } else if (prompt.toLowerCase().includes("how are you")) {
            fakeResponse = "I'm great, thanks for asking! How about you?";
        }
        
        return fakeResponse;
    }

    async speakText(text) {
        if (this.isSpeaking || this.isListening) {
            console.warn('⚠️ Already speaking or listening');
            return;
        }

        if (!this.deepgramApiKey) {
            console.error('❌ Cannot generate speech: Deepgram API key not provided');
            
            if (this.defaultElement && this.responseElement) {
                this.responseElement.textContent = "Error: Deepgram API key not configured";
            }
            return;
        }

        try {
            this.isSpeaking = true;
            this.onSpeakingStart();
            
            if (this.defaultElement && this.responseElement) {
                this.responseElement.textContent = '';
            }

            console.log("🎤 Generating speech with Deepgram:", text);

            const response = await fetch("https://api.deepgram.com/v1/speak?model=aura-asteria-en", {
                method: "POST",
                headers: {
                    "Authorization": `Token ${this.deepgramApiKey}`,
                    "Content-Type": "application/json",
                    "Accept": "audio/mpeg"
                },
                body: JSON.stringify({ text })
            });

            if (!response.ok) {
                throw new Error(`Deepgram error: ${response.status}`);
            }

            const arrayBuffer = await response.arrayBuffer();
            
            if (!this.head.audioCtx) {
                console.error('❌ AudioContext not available');
                throw new Error('AudioContext not initialized');
            }
            
            const audioBuffer = await this.head.audioCtx.decodeAudioData(arrayBuffer);

            console.log(`✅ Audio received: ${audioBuffer.duration.toFixed(2)}s`);

            // ✅ Simple even distribution for better lip-sync
            const words = text.split(/\s+/).filter(w => w.length > 0);
            const durationMs = audioBuffer.duration * 1000;
            const step = durationMs / words.length;
            
            const wtimes = words.map((_, i) => i * step);
            const wdurations = words.map(() => step);

            this.addSpeakingGestures(durationMs);

            this.head.speakAudio({
                audio: audioBuffer,
                words: words,
                wtimes: wtimes,
                wdurations: wdurations,
                markers: [
                    () => this.head.lookAtCamera(300),
                ],
                mtimes: [0]
            }, {
                lipsyncLang: 'en'
            }, (word) => {
                if (this.defaultElement && this.responseElement) {
                    this.responseElement.textContent += word + ' ';
                }
                this.onSpeaking(word);
            });

            setTimeout(() => {
                this.isSpeaking = false;
                this.onSpeakingStop();
                console.log("✅ Speech completed");
            }, durationMs + 200);

        } catch (error) {
            console.error("❌ Deepgram TTS failed:", error);
            this.isSpeaking = false;
            this.onSpeakingStop();
            
            if (this.defaultElement && this.responseElement) {
                this.responseElement.textContent = "Sorry, I couldn't generate the speech...";
            }
        }
    }

    addSpeakingGestures(durationMs) {
        if (!this.head) return;

        const gestureCount = Math.floor(durationMs / 3000);
        
        for (let i = 0; i < gestureCount; i++) {
            const delay = (i * 3000) + Math.random() * 1000;
            
            setTimeout(() => {
                if (this.isSpeaking) {
                    this.head.animQueue.push(this.head.animFactory({
                        name: 'speaking-gesture',
                        dt: [300, 600, 300],
                        vs: {
                            headRotateX: [Math.random() * 0.1 - 0.05, 0],
                            headRotateY: [Math.random() * 0.2 - 0.1, 0],
                            browInnerUp: [Math.random() * 0.3, 0],
                            eyesRotateX: [Math.random() * 0.1, 0]
                        }
                    }));
                }
            }, delay);
        }

        const blinkCount = Math.floor(durationMs / 2000);
        for (let i = 0; i < blinkCount; i++) {
            const delay = Math.random() * durationMs;
            setTimeout(() => {
                if (this.isSpeaking && this.head) {
                    this.head.animQueue.push(this.head.animFactory({
                        name: 'blink',
                        dt: [50, 100, 50],
                        vs: {
                            eyeBlinkLeft: [1, 1, 0],
                            eyeBlinkRight: [1, 1, 0]
                        }
                    }));
                }
            }, delay);
        }
    }

    // ✅ NEW: Create text input like HTML demo
    createTextInput() {
        if (!this.defaultElement) return;
        
        if (document.getElementById('seren-controls')) {
            console.warn('⚠️ Text input already exists');
            return;
        }

        const controls = document.createElement('div');
        controls.id = 'seren-controls';
        controls.style.cssText = `
            position: fixed;
            top: 10px;
            left: 10px;
            right: 10px;
            height: 50px;
            z-index: 1000;
            max-width: 800px;
            margin: 0 auto;
        `;

        const textInput = document.createElement('input');
        textInput.id = 'seren-text';
        textInput.type = 'text';
        textInput.placeholder = 'Type something for Seren to say...';
        textInput.value = 'Hi there! How are you?';
        textInput.style.cssText = `
            width: calc(100% - 110px);
            height: 100%;
            padding: 8px;
            font-size: 20px;
            border-radius: 6px;
            border: none;
            background: #333;
            color: white;
            font-family: Arial;
            box-sizing: border-box;
        `;

        const speakBtn = document.createElement('button');
        speakBtn.id = 'seren-speak';
        speakBtn.textContent = 'Speak';
        speakBtn.style.cssText = `
            position: absolute;
            top: 0;
            right: 0;
            width: 100px;
            height: 100%;
            font-size: 20px;
            background: #0066ff;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-family: Arial;
        `;

        speakBtn.addEventListener('click', async () => {
            const text = textInput.value.trim();
            if (!text || this.isSpeaking) return;

            console.log('🗣️ Speaking text:', text);

            speakBtn.disabled = true;
            speakBtn.textContent = 'Speaking...';
            speakBtn.style.background = '#444';
            speakBtn.style.cursor = 'not-allowed';

            await this.speakText(text);

            speakBtn.disabled = false;
            speakBtn.textContent = 'Speak';
            speakBtn.style.background = '#0066ff';
            speakBtn.style.cursor = 'pointer';
        });

        textInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !this.isSpeaking) {
                speakBtn.click();
            }
        });

        controls.appendChild(textInput);
        controls.appendChild(speakBtn);
        document.body.appendChild(controls);

        this.textInput = textInput;
        this.speakBtn = speakBtn;
        
        console.log('✅ Text input created');
    }

    async loadAvatar() {
        // ✅ Wait for DOM element
        let nodeAvatar = document.getElementById('avatar');
        let attempts = 0;
        
        while (!nodeAvatar && attempts < 20) {
            await new Promise(resolve => setTimeout(resolve, 100));
            nodeAvatar = document.getElementById('avatar');
            attempts++;
        }
        
        if (!nodeAvatar) {
            throw new Error('Avatar container (#avatar) not found after 2 seconds');
        }

        // ✅ Clear any existing canvases
        const existingCanvas = nodeAvatar.querySelector('canvas');
        if (existingCanvas) {
            console.warn('⚠️ Canvas already exists! Cleaning up...');
            existingCanvas.remove();
        }

        this.head = new TalkingHead(nodeAvatar, {
            lipsyncModules: ["en", "fi"],
            cameraView: "upper",
            cameraZoomEnabled: false,
            cameraPanEnable: false,
            cameraRotateEnable: false,
            ttsEndpoint: 'no.json',
            ttsApikey: ''
        });

        window.head = this.head;

        const nodeLoading = document.getElementById('loading');
        
        try {
            console.log('🎭 Loading avatar from:', this.modelURL);
            
            await this.head.showAvatar({
                url: this.modelURL,
                body: 'F',
                avatarMood: 'neutral',
                lipsyncLang: 'en'
            }, (ev) => {
                if (ev.lengthComputable && nodeLoading) {
                    let val = Math.min(100, Math.round(ev.loaded / ev.total * 100));
                    nodeLoading.textContent = "Loading " + val + "%";
                }
            });
            
            console.log('✅ Avatar loaded successfully!');
            this.head.start(); // REQUIRED

            // ✅ Setup raycaster only if click-to-talk enabled
            if (this.enableClickToTalk) {
                this.initRaycaster(this.head.camera, this.head.scene);
            }

            if (nodeLoading) {
                nodeLoading.style.display = 'none';
            }
            
            this.head.scene.children[0].rotateY(-0.2);

            // ✅ Create UI elements
            if (this.defaultElement) {
                this.createResponseDiv();
                
                // ✅ Create text input box
                if (this.enableTextInput) {
                    this.createTextInput();
                }
            }

            // Don't speak automatically
            // await this.speakText("Hello, I am Seren. How can I assist you today?");

        } catch (error) {
            console.error('❌ Avatar load failed:', error);
            if (nodeLoading) {
                nodeLoading.textContent = error.toString();
            }
            throw error;
        }
    }

    createResponseDiv() {
        if (this.responseElement != null || !this.defaultElement) return;
        
        this.responseElement = document.createElement('div');
        this.responseElement.id = 'response';
        this.responseElement.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            color: black;
            border: 4px solid #B19CD9;
            padding: 10px;
            border-radius: 10px;
            max-width: 35%;
            font-weight: bold;
            overflow-wrap: break-word;
            text-align: center;
            background: white;
        `;
        document.body.appendChild(this.responseElement);
    }

    showResponseDiv() {
        if (this.responseElement && this.defaultElement) {
            this.responseElement.style.visibility = 'visible';
        }
    }

    hideResponseDiv() {
        if (this.responseElement && this.defaultElement) {
            this.responseElement.style.visibility = 'hidden';
        }
    }

    updateSlideContext(slideContext) {
        this.currentSlideContext = slideContext;
    }

    async init() {
        await this.loadAvatar();
        return this;
    }
}