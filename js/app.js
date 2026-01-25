const { useState, useEffect, useRef, useCallback } = React;
const { createRoot } = ReactDOM;
const THREE = window.THREE;

// --- ICONOS SVG ---
const IconMusic = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>;
const IconPlay = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const IconClock = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IconTrophy = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>;
const IconMic = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>;
const IconAlert = () => <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>;
const IconLogOut = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>;
const IconZap = () => <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
const IconStar = () => <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;

// --- AUDIO CONSTANTS ---
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const BASE_FREQ_C4 = 261.63;
const INSTRUMENTS = ["Piano", "Cello", "Corno", "Coro", "Fagot"];
const BASE_URL = "https://stormstudios.com.mx/wp-content/App%20AP%20samples";

const getSampleUrl = (instrument, noteIndex, octaveOffset) => {
    const noteName = NOTES[noteIndex];
    const octave = 4 + octaveOffset;
    const encodedNote = encodeURIComponent(noteName);
    return `${BASE_URL}/${instrument}/${encodedNote}${octave}.mp3`;
};

const getNoteFromPitch = (frequency) => {
    const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
    const midi = Math.round(noteNum) + 69;
    const noteIndex = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    const cents = Math.floor((noteNum - Math.round(noteNum)) * 100);
    return { note: NOTES[noteIndex], index: noteIndex, octave: octave, cents: cents, frequency: frequency };
};

const autoCorrelate = (buffer, sampleRate) => {
    let SIZE = buffer.length;
    let rms = 0;
    for (let i = 0; i < SIZE; i++) rms += buffer[i] * buffer[i];
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.002) return -1;
    let r1 = 0, r2 = SIZE - 1, thres = 0.05;
    for (let i = 0; i < SIZE / 2; i++) { if (Math.abs(buffer[i]) < thres) { r1 = i; break; } }
    for (let i = 1; i < SIZE / 2; i++) { if (Math.abs(buffer[SIZE - i]) < thres) { r2 = SIZE - i; break; } }
    buffer = buffer.slice(r1, r2);
    SIZE = buffer.length;
    let c = new Array(SIZE).fill(0);
    for (let i = 0; i < SIZE; i++) { for (let j = 0; j < SIZE - i; j++) c[i] = c[i] + buffer[j] * buffer[j + i]; }
    let d = 0; while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < SIZE; i++) { if (c[i] > maxval) { maxval = c[i]; maxpos = i; } }
    let T0 = maxpos;
    let x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1];
    let a = (x1 + x3 - 2 * x2) / 2;
    let b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);
    return sampleRate / T0;
};

// --- SHADERS & VISUALS ---
const CURVE_STRENGTH = 0.0015;

const injectCurvatureShader = (shader, uniforms) => {
    shader.uniforms.uCameraZ = uniforms.uCameraZ;
    shader.vertexShader = `
    uniform float uCameraZ;
    ${shader.vertexShader}
    `.replace(
    '#include <begin_vertex>',
    `
    #include <begin_vertex>
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float dist = worldPos.z - uCameraZ;
    float curve = dist * dist * ${CURVE_STRENGTH.toFixed(5)};
    transformed.y -= curve;
    `
    );
};

const roadVertexShader = `
varying vec2 vUv;
varying vec3 vWorldPos;
uniform float uCameraZ;
void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    float dist = worldPosition.z - uCameraZ;
    float curve = dist * dist * ${CURVE_STRENGTH.toFixed(5)};
    worldPosition.y -= curve;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const roadFragmentShader = `
varying vec3 vWorldPos;
varying vec2 vUv;

float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

void main() {
    vec3 grassColor = vec3(0.15, 0.55, 0.20);
    vec3 color = grassColor;
    float noise = random(floor(vWorldPos.xz * 1.5));
    color += noise * 0.03;

    if (abs(vWorldPos.x) < 7.0) {
        color = vec3(0.20, 0.20, 0.23);
        float asphaltNoise = random(vWorldPos.xz * 15.0);
        color += asphaltNoise * 0.03;

        if (abs(vWorldPos.x) > 6.2) {
            color = vec3(0.9, 0.9, 0.9);
        }

        if (abs(vWorldPos.x) > 6.5) {
            float check = step(0.5, fract(vWorldPos.z * 0.2));
            color = mix(vec3(0.85, 0.1, 0.1), vec3(0.9, 0.9, 0.9), check);
        }

        if (abs(vWorldPos.x) < 0.3) {
            if (fract(vWorldPos.z * 0.1) < 0.5) {
                color = vec3(0.95, 0.85, 0.1);
            }
        }
    }

    gl_FragColor = vec4(color, 1.0);
}
`;

const createTree = (uniforms) => {
    const group = new THREE.Group();
    const trunkGeo = new THREE.CylinderGeometry(0.5, 0.8, 3, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    trunkMat.onBeforeCompile = (s) => injectCurvatureShader(s, uniforms);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    const type = Math.random() > 0.5 ? 'pine' : 'oak';

    if (type === 'pine') {
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d4c1e, roughness: 0.8, flatShading: true });
        leafMat.onBeforeCompile = (s) => injectCurvatureShader(s, uniforms);

        const l1 = new THREE.Mesh(new THREE.ConeGeometry(3, 4, 8), leafMat);
        l1.position.y = 4;
        l1.castShadow = true;

        const l2 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3, 8), leafMat);
        l2.position.y = 6;
        l2.castShadow = true;

        group.add(l1, l2);
    } else {
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a7023, roughness: 0.8, flatShading: true });
        leafMat.onBeforeCompile = (s) => injectCurvatureShader(s, uniforms);

        const geo = new THREE.DodecahedronGeometry(2.5);
        const crown = new THREE.Mesh(geo, leafMat);
        crown.position.y = 4.5;
        crown.castShadow = true;
        group.add(crown);
    }

    return group;
};

const createDetailedCart = () => {
    const cartGroup = new THREE.Group();
    const bodyColor = 0xd00000;
    const detailColor = 0x222222;
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.2, metalness: 0.3 });
    const darkMat = new THREE.MeshStandardMaterial({ color: detailColor, roughness: 0.5 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.2, metalness: 0.8 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 3.0), bodyMat);
    chassis.position.y = 0.6;
    chassis.castShadow = true;
    cartGroup.add(chassis);

    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.7, 1.0, 4), bodyMat);
    nose.rotation.y = Math.PI / 4;
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.5, -2.0);
    nose.castShadow = true;
    cartGroup.add(nose);

    const spoilerBaseL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.4), darkMat);
    spoilerBaseL.position.set(-0.5, 1.0, 1.2);
    cartGroup.add(spoilerBaseL);
    const spoilerBaseR = spoilerBaseL.clone();
    spoilerBaseR.position.set(0.5, 1.0, 1.2);
    cartGroup.add(spoilerBaseR);
    const spoilerWing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.6), bodyMat);
    spoilerWing.position.set(0, 1.4, 1.2);
    spoilerWing.castShadow = true;
    cartGroup.add(spoilerWing);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 0.8), darkMat);
    seat.position.set(0, 0.8, 0.2);
    cartGroup.add(seat);
    const wheelGeo = new THREE.TorusGeometry(0.2, 0.05, 8, 16);
    const steeringWheel = new THREE.Mesh(wheelGeo, darkMat);
    steeringWheel.position.set(0, 1.0, -0.3);
    steeringWheel.rotation.x = -0.5;
    cartGroup.add(steeringWheel);

    const tireGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.4, 24);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
    const rimGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.42, 16);
    const createWheel = (x, z) => {
        const wGroup = new THREE.Group();
        const tire = new THREE.Mesh(tireGeo, tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wGroup.add(tire);
        const rim = new THREE.Mesh(rimGeo, metalMat);
        rim.rotation.z = Math.PI / 2;
        wGroup.add(rim);
        wGroup.position.set(x, 0.45, z);
        return wGroup;
    };

    cartGroup.add(createWheel(-1.0, 1.0));
    cartGroup.add(createWheel(1.0, 1.0));
    cartGroup.add(createWheel(-1.0, -1.2));
    cartGroup.add(createWheel(1.0, -1.2));

    const engineGeo = new THREE.BoxGeometry(0.8, 0.3, 0.6);
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.4 });
    const engine = new THREE.Mesh(engineGeo, engineMat);
    engine.position.set(0, 0.7, 1.3);
    cartGroup.add(engine);

    const lightGeo = new THREE.BoxGeometry(0.4, 0.1, 0.1);
    const lightMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
    const engineLight = new THREE.Mesh(lightGeo, lightMat);
    engineLight.position.set(0, 0.7, 1.61);
    cartGroup.add(engineLight);
    cartGroup.userData.engineLight = engineLight;

    return cartGroup;
};

// --- APP COMPONENT ---
function App() {
    const [gameState, setGameState] = useState('intro');
    const [score, setScore] = useState(0);
    const [highScore, setHighScore] = useState(0);
    const [level, setLevel] = useState(1);
    const [blocks, setBlocks] = useState([]);
    const [targetBlockId, setTargetBlockId] = useState(null);
    const [detectedNote, setDetectedNote] = useState({ note: '-', cents: 0, frequency: 0 });
    const [isListeningWindowOpen, setIsListeningWindowOpen] = useState(false);
    const [isPlayingSound, setIsPlayingSound] = useState(false);
    const [message, setMessage] = useState("");
    const [inputVolume, setInputVolume] = useState(0);
    const [isTurbo, setIsTurbo] = useState(false);
    const [numBlocks, setNumBlocks] = useState(2);
    const [loadingProgress, setLoadingProgress] = useState(0);
    const [isLoaded, setIsLoaded] = useState(false);
    const [selectedMinutes, setSelectedMinutes] = useState(3);
    const [timeLeft, setTimeLeft] = useState(0);
    const [reactionTime, setReactionTime] = useState(0);
    const [isInteractionActive, setIsInteractionActive] = useState(false);
    const [lastRoundPoints, setLastRoundPoints] = useState(0);
    const [micError, setMicError] = useState(null);

    // --- REFS CRÍTICAS PARA EL BUCLE ---
    const gameStateRef = useRef('intro'); // NUEVO: Para sincronizar estado con bucle
    const audioCtx = useRef(null);
    const analyserRef = useRef(null);
    const micStreamRef = useRef(null);
    const rafId = useRef(null);
    const flowTimeoutRef = useRef(null);
    const blockIdCounter = useRef(0);
    const engineOscRef = useRef(null);
    const engineGainRef = useRef(null);
    const timerIntervalRef = useRef(null);
    const audioCacheRef = useRef({});
    const levelInstrumentRef = useRef(INSTRUMENTS[0]);
    const interactionStartRef = useRef(0);

    const mountRef = useRef(null);
    const sceneRef = useRef(null);
    const cameraRef = useRef(null);
    const rendererRef = useRef(null);
    const cartRef = useRef(null);
    const floorRef = useRef(null);
    const blocksRef = useRef([]);
    const decosRef = useRef([]);
    const cloudsRef = useRef([]);
    const birdsRef = useRef([]);
    const globalUniforms = useRef({ uCameraZ: { value: 0 } });
    const raycaster = useRef(new THREE.Raycaster());
    const mouse = useRef(new THREE.Vector2());
    const animationFrameId = useRef(null);

    const cartTargetZ = useRef(10);
    const spacePressed = useRef(false);
    const levelDepthRef = useRef(0);
    const isMatchingRef = useRef(false);
    const hasCrashedRef = useRef(false);

    // Sincronizar referencia de estado
    useEffect(() => {
        gameStateRef.current = gameState;
    }, [gameState]);

    useEffect(() => {
        const saved = localStorage.getItem('harmonicRunnerHighScore');
        if (saved) setHighScore(parseInt(saved, 10));
        preloadAssets();
        // LIMPIEZA FINAL: Solo cuando el componente se destruye realmente (cerrar pestaña)
        return () => {
            if (rafId.current) cancelAnimationFrame(rafId.current);
            if (micStreamRef.current) micStreamRef.current.getTracks().forEach(track => track.stop());
            if (audioCtx.current) { audioCtx.current.close(); audioCtx.current = null; }
            if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
            if (rendererRef.current) rendererRef.current.dispose();
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    const preloadAssets = async () => {
        const urls = [];
        urls.push({ url: `${BASE_URL}/acierto.mp3` });
        urls.push({ url: `${BASE_URL}/error.mp3` });

        INSTRUMENTS.forEach(inst => {
            for (let offset = -2; offset <= 3; offset++) {
                for (let i = 0; i < 12; i++) {
                    if (offset === 3 && i > 0) continue;
                    const url = getSampleUrl(inst, i, offset);
                    urls.push({ url });
                }
            }
        });

        let loadedCount = 0;
        const total = urls.length;

        const loadAudio = (item) => {
            return new Promise((resolve) => {
                const audio = new Audio();
                audio.src = item.url;
                audio.preload = 'auto';
                const onReady = () => {
                    audioCacheRef.current[item.url] = audio;
                    loadedCount++;
                    setLoadingProgress(Math.floor((loadedCount / total) * 100));
                    resolve();
                };
                audio.addEventListener('canplaythrough', onReady, { once: true });
                audio.addEventListener('error', () => {
                    loadedCount++;
                    setLoadingProgress(Math.floor((loadedCount / total) * 100));
                    resolve();
                }, { once: true });
                setTimeout(() => {
                    if (!audioCacheRef.current[item.url]) {
                        loadedCount++;
                        setLoadingProgress(Math.floor((loadedCount / total) * 100));
                        resolve();
                    }
                }, 2000);
                audio.load();
            });
        };

        const BATCH_SIZE = 10;
        for (let i = 0; i < urls.length; i += BATCH_SIZE) {
            const batch = urls.slice(i, i + BATCH_SIZE);
            await Promise.all(batch.map(loadAudio));
        }
        setIsLoaded(true);
    };

    const updateHighScore = (newScore) => {
        if (newScore > highScore) {
            setHighScore(newScore);
            localStorage.setItem('harmonicRunnerHighScore', newScore.toString());
        }
    };

    // --- FUNCIÓN CLAVE: RESETEO SUAVE ---
    const exitGame = () => {
        // 1. Detener micrófono (privacidad)
        if (micStreamRef.current) {
            micStreamRef.current.getTracks().forEach(track => track.stop());
            micStreamRef.current = null;
        }
        // 2. Detener sonido motor
        if (engineOscRef.current) { try { engineOscRef.current.stop(); } catch(e) {} engineOscRef.current = null; }

        // 3. Resetear variables de estado
        setIsInteractionActive(false);
        setIsPlayingSound(false);
        setIsListeningWindowOpen(false);
        setTargetBlockId(null);
        setMessage("");
        setMicError(null);
        setGameState('intro');

        // 4. Limpiar temporizadores de lógica
        if (flowTimeoutRef.current) clearTimeout(flowTimeoutRef.current);
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

        // 5. Resetear coche visualmente
        if (cartRef.current) {
            cartRef.current.position.z = 10;
            cartTargetZ.current = 10;
        }

        // NOTA: No detenemos animationFrameId ni audioCtx
        // Esto permite que el fondo se siga moviendo en el menú y no haya errores al volver a entrar
    };

    useEffect(() => {
        if (gameState === 'playing') {
            timerIntervalRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerIntervalRef.current);
                        setGameState('finished');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } else {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        }
        return () => {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        };
    }, [gameState]);

    useEffect(() => {
        let interval;
        if (isInteractionActive) {
            interval = setInterval(() => {
                const elapsed = (Date.now() - interactionStartRef.current) / 1000;
                setReactionTime(elapsed);
            }, 50);
        }
        return () => clearInterval(interval);
    }, [isInteractionActive]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const initAudioStack = async () => {
        try {
            setMicError(null);
            // Reutilizar contexto si existe
            if (!audioCtx.current) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                audioCtx.current = new AudioContext();
            }
            if (audioCtx.current.state === 'suspended') {
                await audioCtx.current.resume();
            }

            // Siempre pedir nuevo stream de micro al empezar juego
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            micStreamRef.current = stream;

            const analyser = audioCtx.current.createAnalyser();
            analyser.fftSize = 2048;
            analyserRef.current = analyser;
            const source = audioCtx.current.createMediaStreamSource(stream);
            source.connect(analyser);

            // Iniciar loop de pitch si no está corriendo
            if (!rafId.current) updatePitchLoop();

            return true;
        } catch (err) {
            console.error("Audio Init Error:", err);
            let errMsg = "Error desconocido de audio.";
            if (err.name === 'NotAllowedError') errMsg = "Permiso de micrófono denegado.";
            if (err.name === 'NotFoundError') errMsg = "No se encontró ningún micrófono.";
            setMicError(errMsg);
            setMessage(errMsg);
            return false;
        }
    };

    const startEngineSound = () => {
        if (!audioCtx.current) return;
        try {
            const osc = audioCtx.current.createOscillator();
            const gain = audioCtx.current.createGain();
            const filter = audioCtx.current.createBiquadFilter();
            osc.type = 'sawtooth'; osc.frequency.value = 50;
            filter.type = 'lowpass'; filter.frequency.value = 400;
            gain.gain.value = 0;
            osc.connect(filter); filter.connect(gain); gain.connect(audioCtx.current.destination);
            osc.start();
            engineOscRef.current = osc; engineGainRef.current = gain;
        } catch(e) { console.error("Engine sound error", e); }
    };

    const playCrashImpact = async () => {
        if (!audioCtx.current) return;
        if (audioCtx.current.state === 'suspended') await audioCtx.current.resume();
        const t = audioCtx.current.currentTime;
        const duration = 0.2;
        const buffer = audioCtx.current.createBuffer(1, audioCtx.current.sampleRate * duration, audioCtx.current.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const noise = audioCtx.current.createBufferSource();
        noise.buffer = buffer;
        const noiseFilter = audioCtx.current.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(400, t);
        noiseFilter.frequency.exponentialRampToValueAtTime(100, t + duration - 0.1);
        const noiseGain = audioCtx.current.createGain();
        noiseGain.gain.setValueAtTime(0.8, t); noiseGain.gain.exponentialRampToValueAtTime(0.01, t + duration);
        noise.connect(noiseFilter); noiseFilter.connect(noiseGain); noiseGain.connect(audioCtx.current.destination);
        noise.start(t);
    };

    const playAudioFile = async (filename) => {
        const url = `${BASE_URL}/${filename}`;
        if (audioCacheRef.current[url]) {
            const sound = audioCacheRef.current[url];
            sound.currentTime = 0;
            sound.volume = 1.0;
            sound.play().catch(e => console.log("Audio play error", e));
        } else {
            try {
                const audio = new Audio(url);
                await audio.play();
            } catch (e) {
                console.error("Error playing audio file:", filename, e);
            }
        }
    };

    const playSampleChord = (notes, forcedInstrument = null) => {
        const instrument = forcedInstrument || INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
        notes.forEach(n => {
            let noteIndex, octaveOffset;
            if (typeof n === 'number') {
                const data = getNoteFromPitch(n);
                noteIndex = data.index;
                octaveOffset = data.octave - 4;
            } else {
                noteIndex = n.noteIndex;
                octaveOffset = n.octaveOffset;
            }
            const url = getSampleUrl(instrument, noteIndex, octaveOffset);
            if (audioCacheRef.current[url]) {
                const audio = audioCacheRef.current[url];
                audio.currentTime = 0;
                audio.volume = 0.25;
                audio.play().catch(e => console.log("Cached play error", e));
            } else {
                const audio = new Audio(url);
                audio.volume = 0.25;
                audio.play().catch(e => console.log("Error playing sample:", url, e));
            }
        });
    };

    const updatePitchLoop = useCallback(() => {
        // Si el contexto se cerró, paramos el loop
        if (!audioCtx.current) {
            rafId.current = null;
            return;
        }

        if (analyserRef.current) {
            const buffer = new Float32Array(analyserRef.current.fftSize);
            analyserRef.current.getFloatTimeDomainData(buffer);
            let rms = 0;
            for (let i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i];
            rms = Math.sqrt(rms / buffer.length);
            setInputVolume(Math.min(100, rms * 500));
            const pitch = autoCorrelate(buffer, audioCtx.current.sampleRate);
            if (pitch !== -1 && pitch > 55 && pitch < 4000) {
                setDetectedNote(getNoteFromPitch(pitch));
            } else {
                setDetectedNote(prev => ({ ...prev, frequency: 0 }));
            }
        }
        rafId.current = requestAnimationFrame(updatePitchLoop);
    }, []);

    const handleKeyDown = (e) => { if (e.code === 'Space') { spacePressed.current = true; setIsTurbo(true); } };
    const handleKeyUp = (e) => { if (e.code === 'Space') { spacePressed.current = false; setIsTurbo(false); } };

    // --- SCENE SETUP (ONE TIME RUN) ---
    useEffect(() => {
        if (!mountRef.current) return;

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        const scene = new THREE.Scene();
        const skyColor = 0x87CEEB;
        scene.background = new THREE.Color(skyColor);
        scene.fog = new THREE.Fog(skyColor, 20, 200);
        sceneRef.current = scene;

        const camera = new THREE.PerspectiveCamera(60, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);
        camera.position.set(0, 5, 16);
        cameraRef.current = camera;

        const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
        renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        mountRef.current.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        const ambientLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
        scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
        dirLight.position.set(50, 100, 50);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 500;
        dirLight.shadow.bias = -0.001;

        const d = 100;
        dirLight.shadow.camera.left = -d;
        dirLight.shadow.camera.right = d;
        dirLight.shadow.camera.top = d;
        dirLight.shadow.camera.bottom = -d;
        scene.add(dirLight);

        const floorGroup = new THREE.Group();
        scene.add(floorGroup);
        floorRef.current = floorGroup;

        const planeGeo = new THREE.PlaneGeometry(300, 300, 150, 150);
        const planeMat = new THREE.ShaderMaterial({
            vertexShader: roadVertexShader,
            fragmentShader: roadFragmentShader,
            uniforms: { uCameraZ: globalUniforms.current.uCameraZ },
            side: THREE.DoubleSide,
            glslVersion: THREE.GLSL1
        });
        const plane = new THREE.Mesh(planeGeo, planeMat);
        plane.rotation.x = -Math.PI / 2;
        plane.receiveShadow = true;
        floorGroup.add(plane);

        const numDecos = 400;
        for(let i=0; i<numDecos; i++) {
            const tree = createTree(globalUniforms.current);
            const side = Math.random() > 0.5 ? 1 : -1;
            const distance = 9 + Math.random() * 50;
            const xPos = side * distance;
            const zPos = 20 - Math.random() * 600;
            const scale = 1.2 + Math.random() * 0.8;
            tree.scale.set(scale, scale, scale);
            tree.position.set(xPos, -0.5, zPos);
            scene.add(tree);
            decosRef.current.push(tree);
        }

        const cloudMat = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, flatShading: true });
        const cloudGeo = new THREE.SphereGeometry(1, 7, 7);
        const numClouds = 30;
        for(let i=0; i<numClouds; i++) {
            const cloudGroup = new THREE.Group();
            const blobs = 3 + Math.floor(Math.random() * 5);
            for(let j=0; j<blobs; j++){
                const mesh = new THREE.Mesh(cloudGeo, cloudMat);
                mesh.position.set((Math.random()-0.5)*4, (Math.random()-0.5)*2, (Math.random()-0.5)*2);
                const s = 1 + Math.random() * 2;
                mesh.scale.set(s, s, s);
                cloudGroup.add(mesh);
            }
            cloudGroup.position.set((Math.random()-0.5)*200, 30+Math.random()*20, 100-Math.random()*400);
            scene.add(cloudGroup);
            cloudsRef.current.push(cloudGroup);
        }

        const birdBodyGeo = new THREE.ConeGeometry(0.2, 0.8, 4);
        const birdWingGeo = new THREE.BoxGeometry(0.8, 0.05, 0.3);
        const birdMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5 });
        const numBirds = 25;
        for(let i=0; i<numBirds; i++) {
            const bGroup = new THREE.Group();
            const body = new THREE.Mesh(birdBodyGeo, birdMat);
            body.rotation.x = Math.PI / 2;
            bGroup.add(body);
            const lWing = new THREE.Mesh(birdWingGeo, birdMat);
            lWing.position.set(-0.4, 0, 0); bGroup.add(lWing);
            const rWing = new THREE.Mesh(birdWingGeo, birdMat);
            rWing.position.set(0.4, 0, 0); bGroup.add(rWing);
            bGroup.userData = { velocity: new THREE.Vector3((Math.random()-0.5)*0.4, 0, (Math.random()*0.3)+0.5), wingSpeed: 0.3+Math.random()*0.3, offset: Math.random()*100, lWing, rWing };
            bGroup.position.set((Math.random()-0.5)*100, 15+Math.random()*25, 50-Math.random()*200);
            bGroup.scale.set(2, 2, 2);
            scene.add(bGroup);
            birdsRef.current.push(bGroup);
        }

        const cartGroup = createDetailedCart();
        cartGroup.position.z = 10;
        cartRef.current = cartGroup;
        scene.add(cartGroup);

        const shakeIntensity = { val: 0 };

        // --- ANIMATION LOOP (PERSISTENT) ---
        const animate = () => {
            animationFrameId.current = requestAnimationFrame(animate);

            // Si el renderer o la cámara murieron, paramos
            if (!rendererRef.current || !cameraRef.current) return;

            const camZ = cameraRef.current.position.z;
            const time = Date.now() * 0.001;

            // 1. Animar ambiente (siempre corre)
            cloudsRef.current.forEach(cloud => {
                cloud.position.x += 0.02;
                if (cloud.position.z > camZ + 50) {
                    cloud.position.z = camZ - 400 - Math.random() * 100;
                    cloud.position.x = (Math.random() - 0.5) * 200;
                }
            });

            birdsRef.current.forEach(bird => {
                bird.position.add(bird.userData.velocity);
                const flap = Math.sin(time * 20 * bird.userData.wingSpeed + bird.userData.offset);
                bird.userData.lWing.rotation.z = flap * 0.5;
                bird.userData.rWing.rotation.z = -flap * 0.5;
                bird.rotation.z = flap * 0.1;
                bird.rotation.y = Math.atan2(-bird.userData.velocity.z, bird.userData.velocity.x) + Math.PI / 2;
                if(bird.position.z > camZ + 50) {
                    bird.position.z = camZ - 300 - Math.random() * 100;
                    bird.position.x = (Math.random() - 0.5) * 100;
                }
            });

            // 2. Lógica del coche
            if (cartRef.current && floorRef.current) {
                const currentZ = cartRef.current.position.z;
                const targetZ = cartTargetZ.current;
                const dist = targetZ - currentZ;

                globalUniforms.current.uCameraZ.value = cameraRef.current.position.z;

                let speed = 0.08;
                if (spacePressed.current) {
                    speed = 0.3;
                    if (Math.random() > 0.5) cartRef.current.userData.engineLight.material.color.setHex(0xffffff);
                    else cartRef.current.userData.engineLight.material.color.setHex(0x00ffff);
                } else {
                    cartRef.current.userData.engineLight.material.color.setHex(0x005555);
                }

                const isMoving = Math.abs(dist) > 0.1;

                // Detectar choque
                if (!isMoving && !hasCrashedRef.current && Math.abs(dist) < 0.5) {
                    // --- SOLUCIÓN: Usar gameStateRef para verificar estado actual ---
                    // Solo si estamos jugando (NO en intro), activamos el choque
                    if (gameStateRef.current === 'playing') {
                        hasCrashedRef.current = true;
                        playCrashImpact();
                        shakeIntensity.val = 1.0;
                        interactionStartRef.current = Date.now();
                        setIsInteractionActive(true);
                    }
                }

                // Sonido motor
                if (engineOscRef.current && audioCtx.current) {
                    const targetVol = isMoving ? (spacePressed.current ? 0.1 : 0.05) : 0;
                    const targetFreq = spacePressed.current ? 150 : 60;
                    try {
                        engineOscRef.current.frequency.setTargetAtTime(targetFreq, audioCtx.current.currentTime, 0.1);
                        engineGainRef.current.gain.setTargetAtTime(targetVol, audioCtx.current.currentTime, 0.2);
                    } catch(e) {}
                }

                // Movimiento físico
                if (isMoving) {
                    const move = Math.sign(dist) * speed;
                    if (Math.abs(move) > Math.abs(dist)) {
                        cartRef.current.position.z = targetZ;
                    } else {
                        cartRef.current.position.z += move;
                    }
                    cartRef.current.children.forEach(child => {
                        if (child.type === 'Group') {
                            child.children[0].rotation.x += speed * 2;
                            child.children[1].rotation.x += speed * 2;
                        }
                    });
                    cartRef.current.children[0].position.y = 0.6 + Math.sin(time * 50) * 0.005;
                }

                // Cámara sigue al coche
                const desiredCamZ = cartRef.current.position.z + 10;
                cameraRef.current.position.z += (desiredCamZ - cameraRef.current.position.z) * 0.1;

                // Shake effect
                let shakeY = 0; let shakeX = 0;
                if (shakeIntensity.val > 0) {
                    shakeX = (Math.random() - 0.5) * shakeIntensity.val * 0.5;
                    shakeY = (Math.random() - 0.5) * shakeIntensity.val * 0.5;
                    shakeIntensity.val *= 0.9;
                    if (shakeIntensity.val < 0.01) shakeIntensity.val = 0;
                }

                cameraRef.current.position.y = 5 + Math.sin(time * 0.5) * 0.1 + shakeY;
                cameraRef.current.position.x = shakeX;
                cameraRef.current.lookAt(0, 1.5 + shakeY, cartRef.current.position.z - 10);

                // Infinite floor
                const snap = 20;
                const gridZ = Math.floor(cameraRef.current.position.z / snap) * snap;
                floorRef.current.position.z = gridZ;

                // Infinite decor
                const recycleDist = 20;
                const spawnAhead = 400;
                decosRef.current.forEach(group => {
                    if (group.position.z > cameraRef.current.position.z + recycleDist) {
                        group.position.z = cameraRef.current.position.z - spawnAhead - Math.random() * 100;
                        const side = Math.random() > 0.5 ? 1 : -1;
                        const distance = 9 + Math.random() * 50;
                        group.position.x = side * distance;
                        group.rotation.y = Math.random() * Math.PI;
                    }
                });
            }

            // 3. Animar bloques
            blocksRef.current.forEach(bObj => {
                if (bObj.mesh) {
                    if (bObj.id === window.targetBlockIdRef) {
                        const s = 1 + Math.sin(time * 10) * 0.05;
                        bObj.mesh.scale.set(s, s, s);
                        bObj.mesh.rotation.y += 0.02;
                        if (isMatchingRef.current) {
                            bObj.material.emissive.setHex(0xffffff);
                            bObj.material.emissiveIntensity = 1;
                        } else {
                            if (window.isListeningRef) {
                                const pulse = (Math.sin(time * 8) + 1) * 0.1 + 0.2;
                                bObj.material.emissive.setHex(0x4444ff);
                                bObj.material.emissiveIntensity = Math.max(pulse, bObj.mesh.userData.healthRatio || 0);
                            } else {
                                bObj.material.emissiveIntensity = 0;
                            }
                        }
                    } else {
                        bObj.mesh.scale.set(1, 1, 1);
                        bObj.material.emissiveIntensity = 0;
                        bObj.mesh.rotation.y = 0;
                    }
                }
            });

            renderer.render(scene, camera);
        };
        animate(); // START LOOP

        const handleResize = () => {
            if (mountRef.current && cameraRef.current && rendererRef.current) {
                cameraRef.current.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
                cameraRef.current.updateProjectionMatrix();
                rendererRef.current.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
                rendererRef.current.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            }
        };
        window.addEventListener('resize', handleResize);
        setTimeout(handleResize, 100);

        return () => {
            window.removeEventListener('resize', handleResize);
            // IMPORTANTE: NO CANCELAMOS EL LOOP AQUI para que sobreviva a "exitGame"
        };
    }, []);

    useEffect(() => {
        if (!sceneRef.current) return;
        const currentIds = blocks.map(b => b.id).sort().join(',');
        const refIds = blocksRef.current.map(b => b.id).sort().join(',');
        if (currentIds !== refIds) {
            blocksRef.current.forEach(b => sceneRef.current.remove(b.mesh));
            blocksRef.current = [];
            if (gameState === 'playing' && blocks.length > 0) {
                blocks.forEach((block, idx) => {
                    const geometry = new THREE.BoxGeometry(2.5, 2.5, 2.5);
                    const color = block.noteIndex % 2 === 0 ? 0x3b82f6 : 0xa855f7;
                    const material = new THREE.MeshStandardMaterial({ color: color, roughness: 0.3, metalness: 0.1, transparent: true, opacity: block.solved ? 0.3 : 0.9, wireframe: block.solved });
                    material.onBeforeCompile = (shader) => injectCurvatureShader(shader, globalUniforms.current);
                    const mesh = new THREE.Mesh(geometry, material);
                    mesh.position.set(0, 1.5 + (idx * 3.0), levelDepthRef.current);
                    mesh.castShadow = true;
                    mesh.userData = { id: block.id, healthRatio: 0 };
                    const borderGeo = new THREE.BoxGeometry(2.6, 2.6, 2.6);
                    const borderMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.2 });
                    borderMat.onBeforeCompile = (shader) => injectCurvatureShader(shader, globalUniforms.current);
                    const border = new THREE.Mesh(borderGeo, borderMat);
                    mesh.add(border);
                    sceneRef.current.add(mesh);
                    blocksRef.current.push({ id: block.id, mesh, material });
                });
            }
        }
    }, [blocks, level, gameState]);

    useEffect(() => {
        window.targetBlockIdRef = targetBlockId;
        window.isListeningRef = isListeningWindowOpen;
        blocks.forEach(blockData => {
            const bObj = blocksRef.current.find(b => b.id === blockData.id);
            if (bObj) {
                bObj.mesh.userData.healthRatio = blockData.health / 100;
                bObj.material.opacity = blockData.solved ? 0.1 : 0.9;
                bObj.material.wireframe = blockData.solved;
            }
        });
    }, [blocks, targetBlockId, isListeningWindowOpen]);

    const spawnLevel = useCallback((targetLevel) => {
        const newDepth = -(targetLevel * 50);
        levelDepthRef.current = newDepth;
        cartTargetZ.current = newDepth + 5;
        hasCrashedRef.current = false;
        setReactionTime(0);
        setIsInteractionActive(false);
        levelInstrumentRef.current = INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
        const rangeMin = -24; const rangeMax = 36;
        const newBlocks = []; const usedNotes = new Set();
        const getProps = (semiOffset) => {
            const noteIndex = ((semiOffset % 12) + 12) % 12;
            const octaveOffset = Math.floor(semiOffset / 12);
            return { noteIndex, octaveOffset };
        };
        for (let i = 0; i < numBlocks; i++) {
            let randomNote;
            do { randomNote = Math.floor(Math.random() * (rangeMax - rangeMin + 1)) + rangeMin; } while (usedNotes.has(randomNote));
            usedNotes.add(randomNote);
            const p = getProps(randomNote);
            newBlocks.push({ id: `block-${blockIdCounter.current++}`, noteIndex: p.noteIndex, octaveOffset: p.octaveOffset, noteName: NOTES[p.noteIndex], health: 0, solved: false });
        }
        newBlocks.sort((a, b) => {
            const pitchA = a.noteIndex + (a.octaveOffset * 12);
            const pitchB = b.noteIndex + (b.octaveOffset * 12);
            return pitchA - pitchB;
        });
        setBlocks(newBlocks);
        setTargetBlockId(null);
        setMessage("¡Obstáculo adelante! Toca para analizar.");
    }, [numBlocks]);

    const startGame = async () => {
        const success = await initAudioStack();
        if (!success) return;
        setGameState('playing');
        setScore(0);
        setTimeLeft(selectedMinutes * 60);
        setReactionTime(0);
        setIsInteractionActive(false);
        startEngineSound();
        if (cartRef.current) cartRef.current.position.z = 10;
        if (cameraRef.current) cameraRef.current.position.set(0, 5, 16);
        if (floorRef.current) floorRef.current.position.z = 0;
        decosRef.current.forEach((group) => {
            const zPos = 20 - Math.random() * 600;
            group.position.z = zPos;
        });
        setLevel(1);
        setTargetBlockId(null);
        spawnLevel(1);
    };

    const calculatePoints = () => {
        const now = Date.now();
        const durationMs = now - interactionStartRef.current;
        const durationSec = durationMs / 1000;
        const safeDuration = Math.max(durationSec, 0.5);
        const basePoints = 100 * (1 / safeDuration);
        let difficultyMult = 1;
        if (numBlocks === 2) difficultyMult = 1.5;
        if (numBlocks === 3) difficultyMult = 2.5;
        if (numBlocks === 4) difficultyMult = 4.0;
        const finalPoints = Math.round(basePoints * difficultyMult);
        return Math.min(finalPoints, 2000);
    };

    const nextLevel = useCallback(() => {
        setGameState('playing');
        setLevel(prevLevel => {
            const nextLvl = prevLevel + 1;
            spawnLevel(nextLvl);
            return nextLvl;
        });
        setTargetBlockId(null);
        setIsListeningWindowOpen(false);
        setIsPlayingSound(false);
        if (flowTimeoutRef.current) clearTimeout(flowTimeoutRef.current);
    }, [spawnLevel, numBlocks]);

    const handleBlockClick = async (id) => {
        if (audioCtx.current?.state === 'suspended') await audioCtx.current.resume();
        if (flowTimeoutRef.current) clearTimeout(flowTimeoutRef.current);
        const block = blocks.find(b => b.id === id);
        if (!block || block.solved) {
            if (block) playSampleChord([{ noteIndex: block.noteIndex, octaveOffset: block.octaveOffset }], levelInstrumentRef.current);
            return;
        }
        setTargetBlockId(id);
        setMessage("Escucha...");
        setIsPlayingSound(true);
        setIsListeningWindowOpen(false);
        playSampleChord(blocks.map(b => ({ noteIndex: b.noteIndex, octaveOffset: b.octaveOffset })), levelInstrumentRef.current);
        flowTimeoutRef.current = setTimeout(() => {
            setIsPlayingSound(false);
            setIsListeningWindowOpen(true);
            setMessage("¡CANTA: " + block.noteName + "!");
            flowTimeoutRef.current = setTimeout(() => {
                setIsListeningWindowOpen(false);
                setMessage("Tiempo agotado.");
                playAudioFile('error.mp3');
                setTargetBlockId(null);
            }, 3000); // 3 segundos para responder
        }, 3000); // 3 segundos de escucha inicial
    };

    useEffect(() => {
        if (gameState !== 'playing' || !isListeningWindowOpen || detectedNote.frequency === 0 || !targetBlockId) return;
        setBlocks(prev => prev.map(b => {
            if (b.id === targetBlockId && !b.solved) {
                const targetIndex = (b.noteIndex % 12 + 12) % 12;
                const inputIndex = (detectedNote.index % 12 + 12) % 12;
                if (targetIndex === inputIndex) {
                    const fill = 4.0;
                    const nh = Math.min(100, b.health + fill);
                    if (nh >= 100) return { ...b, health: 100, solved: true };
                    return { ...b, health: nh };
                }
            }
            return b;
        }));
    }, [detectedNote, isListeningWindowOpen, targetBlockId, gameState]);

    useEffect(() => {
        const targetBlock = blocks.find(b => b.id === targetBlockId);
        if (targetBlock && targetBlock.solved && isListeningWindowOpen) {
            if (flowTimeoutRef.current) clearTimeout(flowTimeoutRef.current);
            playAudioFile('acierto.mp3');
            setTargetBlockId(null);
            setIsListeningWindowOpen(false);
            setMessage("¡Correcto!");
        }
    }, [blocks, targetBlockId, isListeningWindowOpen]);

    useEffect(() => {
        if (gameState === 'playing' && blocks.length > 0 && blocks.every(b => b.solved)) {
            setIsInteractionActive(false);
            const pointsEarned = calculatePoints();
            setLastRoundPoints(pointsEarned);
            setScore(s => {
                const newScore = s + pointsEarned;
                updateHighScore(newScore);
                return newScore;
            });
            setGameState('success');
            const currentDepth = -(level * 50);
            cartTargetZ.current = currentDepth - 20;
        }
    }, [blocks, gameState, level]);

    useEffect(() => {
        if (gameState === 'success') {
            const timer = setTimeout(() => { nextLevel(); }, 2000);
            return () => clearTimeout(timer);
        }
    }, [gameState, nextLevel]);

    const renderCanvasClick = (e) => {
        if (gameState !== 'playing') return;
        const rect = mountRef.current.getBoundingClientRect();
        mouse.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.current.setFromCamera(mouse.current, cameraRef.current);
        const intersects = raycaster.current.intersectObjects(sceneRef.current.children);
        for (let i = 0; i < intersects.length; i++) {
            const id = intersects[i].object.userData.id;
            if (id) {
                const block = blocks.find(b => b.id === id);
                if (block && !block.solved) { handleBlockClick(id); break; }
            } else if (intersects[i].object.parent && intersects[i].object.parent.userData.id) {
                const id = intersects[i].object.parent.userData.id;
                const block = blocks.find(b => b.id === id);
                if (block && !block.solved) { handleBlockClick(id); break; }
            }
        }
    };

    return (
        <div className="w-full h-full flex flex-col font-sans relative select-none">
        <div ref={mountRef} className="absolute inset-0 z-0 cursor-pointer" onClick={renderCanvasClick}></div>
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col p-6">
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-3 bg-slate-900 p-3 rounded-xl border border-white/10 text-white">
                    <div className="bg-indigo-600 p-2 rounded-lg"><IconMusic /></div>
                    <div>
                        <h1 className="font-bold text-sm">Harmonic Runner HD</h1>
                        <div className="text-xs text-gray-400">Tramo {level}</div>
                    </div>
                </div>
                {gameState !== 'intro' && (
                    <div className="flex flex-col items-center gap-2 absolute left-1/2 -translate-x-1/2">
                        <div className={`flex items-center gap-2 bg-slate-900 px-6 py-2 rounded-full border shadow-lg transition-colors ${timeLeft < 30 ? 'border-red-500 text-red-400 animate-pulse' : 'border-blue-500/30 text-white'}`}>
                            <IconClock />
                            <span className="text-2xl font-mono font-bold tracking-widest">{formatTime(timeLeft)}</span>
                        </div>
                        {(isInteractionActive || reactionTime > 0) && (
                            <div className={`flex items-center gap-2 px-4 py-1 rounded-full border transition-all ${isInteractionActive ? 'bg-yellow-500/20 border-yellow-500 text-yellow-200 animate-pulse' : 'bg-green-500/20 border-green-500 text-green-200 scale-110'}`}>
                                <span className="font-mono font-bold">{reactionTime.toFixed(2)}s</span>
                            </div>
                        )}
                    </div>
                )}
                <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                        {gameState !== 'intro' && (
                            <button onClick={exitGame} className="pointer-events-auto bg-red-600/80 hover:bg-red-500 text-white p-2 rounded-full border border-red-400/50 shadow-lg transition-all active:scale-95" title="Salir al menú">
                                <IconLogOut />
                            </button>
                        )}
                        <div className="flex items-center gap-2 bg-slate-900 px-4 py-2 rounded-full border border-yellow-500/30 text-white">
                            <IconTrophy />
                            <span className="font-mono font-bold text-yellow-400">{score}</span>
                        </div>
                    </div>
                    <div className="text-[10px] text-gray-400 font-mono flex items-center gap-1 bg-black/40 px-2 py-1 rounded-full">
                        <IconStar /> RECORD HOY: {highScore}
                    </div>
                    {isTurbo && <div className="text-xs font-bold text-cyan-400 animate-pulse flex items-center gap-1"><IconZap /> TURBO</div>}
                </div>
            </div>
            <div className="flex-1 flex items-center justify-center">
                {micError && (
                     <div className="absolute top-20 bg-red-900/90 border border-red-500 p-4 rounded-xl text-center max-w-sm shadow-2xl z-50">
                        <div className="flex items-center justify-center gap-2 text-red-300 font-bold mb-2">
                            <IconAlert /> ERROR DE AUDIO
                        </div>
                        <p className="text-sm text-gray-200 mb-4">{micError}</p>
                        <button onClick={() => setMicError(null)} className="bg-red-800 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-bold pointer-events-auto">Entendido</button>
                     </div>
                )}
                {gameState === 'intro' && (
                    <div className="bg-slate-900/90 p-8 rounded-2xl border border-indigo-500/50 text-center pointer-events-auto max-w-sm shadow-2xl w-full">
                        <h2 className="text-2xl font-bold mb-4 text-white">Configuración</h2>
                        {!isLoaded ? (
                            <div className="mb-6">
                                <div className="text-cyan-400 text-sm font-bold mb-2 flex items-center justify-center gap-2 animate-pulse">
                                    CARGANDO LIBRERÍA DE SONIDO...
                                </div>
                                <div className="w-full bg-slate-800 h-4 rounded-full overflow-hidden border border-white/10">
                                    <div className="bg-cyan-500 h-full transition-all duration-200 ease-out" style={{ width: `${loadingProgress}%` }}></div>
                                </div>
                                <div className="text-right text-xs text-gray-400 mt-1 font-mono">{loadingProgress}%</div>
                            </div>
                        ) : (
                            <div className="mb-6 bg-green-900/30 border border-green-500/30 p-3 rounded-lg text-green-300 text-xs flex items-center justify-center gap-2">
                                <IconMusic /> ¡Librería de audio lista!
                            </div>
                        )}
                        <p className="text-gray-300 mb-2 text-xs uppercase tracking-widest">Dificultad (Notas)</p>
                        <div className="flex gap-2 justify-center mb-6">
                            {[1, 2, 3, 4].map(n => {
                                let bonusText = "";
                                if (n === 2) bonusText = "x1.5";
                                if (n === 3) bonusText = "x2.5";
                                if (n === 4) bonusText = "x4.0";
                                return (
                                    <button key={n} onClick={() => setNumBlocks(n)} className={`relative p-3 rounded-lg border font-bold transition-all ${numBlocks === n ? 'bg-indigo-600 border-indigo-400 text-white scale-110 shadow-lg' : 'bg-slate-800 border-slate-600 text-gray-400 hover:bg-slate-700'}`}>
                                        {n}
                                        {bonusText && <span className="absolute -top-2 -right-2 bg-yellow-500 text-black text-[9px] px-1 rounded-full animate-pulse">{bonusText}</span>}
                                    </button>
                                );
                            })}
                        </div>
                        <p className="text-gray-300 mb-2 text-xs uppercase tracking-widest">Duración (Minutos)</p>
                        <div className="flex items-center justify-center gap-4 mb-8">
                            <button onClick={() => setSelectedMinutes(Math.max(1, selectedMinutes - 1))} className="p-2 bg-slate-700 text-white rounded-full hover:bg-slate-600">-</button>
                            <div className="text-2xl font-bold font-mono text-blue-400 w-16">{selectedMinutes}:00</div>
                            <button onClick={() => setSelectedMinutes(Math.min(10, selectedMinutes + 1))} className="p-2 bg-slate-700 text-white rounded-full hover:bg-slate-600">+</button>
                        </div>
                        <button onClick={startGame} disabled={!isLoaded} className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-xl border-b-4 transition-all ${isLoaded ? 'bg-green-600 hover:bg-green-500 border-green-800 text-white active:scale-95 cursor-pointer' : 'bg-slate-700 border-slate-800 text-gray-500 cursor-not-allowed'}`}>
                            <IconPlay /> {isLoaded ? "COMENZAR CARRERA" : "ESPERANDO AUDIO..."}
                        </button>
                    </div>
                )}
                {gameState === 'finished' && (
                    <div className="bg-slate-900/90 p-8 rounded-2xl border border-red-500/50 text-center pointer-events-auto max-w-sm shadow-2xl animate-in fade-in zoom-in duration-300">
                        <IconAlert />
                        <h2 className="text-3xl font-bold mb-2 text-white">¡Tiempo Agotado!</h2>
                        <p className="text-gray-400 mb-6">La carrera ha terminado.</p>
                        <div className="bg-slate-800/50 p-4 rounded-xl mb-6 border border-white/10">
                            <div className="text-sm text-gray-400 mb-1">Puntuación Final</div>
                            <div className="text-4xl font-bold text-yellow-400 font-mono">{score}</div>
                        </div>
                        <button onClick={() => setGameState('intro')} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold shadow-lg">VOLVER AL MENÚ</button>
                    </div>
                )}
                {gameState === 'success' && (
                    <div className="animate-bounce text-center transition-all duration-[3000ms] ease-in">
                        <div className="mt-8 flex justify-center">
                            <div className="w-24 h-24 bg-gradient-to-br from-yellow-300 to-orange-500 rounded-full shadow-[0_0_50px_rgba(250,204,21,0.8)] flex items-center justify-center animate-pulse border-4 border-white/40">
                            <span className="text-4xl text-white">+{lastRoundPoints}</span>
                            </div>
                        </div>
                    </div>
                )}
                {message && gameState === 'playing' && (
                    <div className={`absolute top-1/4 px-6 py-3 rounded-full border transition-all duration-300 ${isListeningWindowOpen ? 'bg-green-500/20 border-green-500 text-green-200 scale-110 shadow-[0_0_30px_rgba(34,197,94,0.4)]' : 'bg-slate-800/80 border-white/10 text-white'}`}>
                        <div className="flex items-center gap-2 font-bold tracking-widest uppercase text-sm">
                            {message}
                        </div>
                    </div>
                )}
            </div>
            <div className="pointer-events-auto max-w-md mx-auto w-full">
                <div className={`bg-slate-900 rounded-xl p-4 border transition-all text-white ${isListeningWindowOpen ? 'border-green-500 shadow-[0_0_30px_rgba(34,197,94,0.2)]' : 'border-slate-700'}`}>
                    <div className="flex justify-between items-end mb-2">
                        <span className="text-xs uppercase tracking-widest text-gray-400 flex items-center gap-2">
                            <IconMusic /> Detector
                        </span>
                        <span className="text-3xl font-mono font-bold">
                            {detectedNote.frequency > 0 ? detectedNote.note : '--'}
                        </span>
                    </div>
                    <div className="relative h-2 bg-gray-800 rounded-full mb-2 overflow-hidden">
                        <div className="absolute left-1/2 w-0.5 h-full bg-white/30"></div>
                        <div className={`absolute h-full w-2 rounded-full transition-all duration-100 -translate-x-1/2 ${Math.abs(detectedNote.cents) < 15 ? 'bg-green-500' : 'bg-yellow-500'}`} style={{ left: `${detectedNote.frequency > 0 ? 50 + detectedNote.cents : 50}%`, opacity: detectedNote.frequency > 0 ? 1 : 0 }}></div>
                    </div>
                    <div className="flex items-center gap-2">
                        <IconMic />
                        <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-gray-500 transition-all duration-75" style={{ width: `${inputVolume}%` }}></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        </div>
    );
}

const root = createRoot(document.getElementById('root'));
root.render(<App />);
