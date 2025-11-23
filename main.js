        // --- CONFIGURATION ---
        const MODEL_URL = 'https://raw.githubusercontent.com/pmndrs/drei-assets/master/soda-can/soda-can.glb';
        
        // --- THREE.JS SETUP ---
        const container = document.getElementById('webgl-container');
        const scene = new THREE.Scene();
        
        // Improved fog for depth
        scene.fog = new THREE.FogExp2(0x050505, 0.03);

        const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.set(0, 0, 12);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(renderer.domElement);

        // --- MOUSE INTERACTION STATE ---
        const mouse = new THREE.Vector2();
        const windowHalfX = window.innerWidth / 2;
        const windowHalfY = window.innerHeight / 2;

        document.addEventListener('mousemove', (event) => {
            mouse.x = (event.clientX - windowHalfX) / 1000; // Divided for subtle effect
            mouse.y = (event.clientY - windowHalfY) / 1000;
        });

        // --- LIGHTING ---
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
        scene.add(ambientLight);

        const keyLight = new THREE.SpotLight(0xffffff, 10);
        keyLight.position.set(5, 5, 5);
        keyLight.angle = Math.PI / 6;
        keyLight.penumbra = 0.5;
        keyLight.castShadow = true;
        scene.add(keyLight);

        // Rim lights (Colorful)
        const rimLight1 = new THREE.PointLight(0x6b21a8, 20); // Purple
        rimLight1.position.set(-5, 0, -5);
        scene.add(rimLight1);

        const rimLight2 = new THREE.PointLight(0xccff00, 10); // Green
        rimLight2.position.set(5, -2, -5);
        scene.add(rimLight2);

        // --- TEXTURE GEN ---
        function createBrandedTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 1024;
            canvas.height = 1024;
            const ctx = canvas.getContext('2d');

            // Dark Metal Background
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(0, 0, 1024, 1024);
            
            // Noise/Grit
            for(let i=0; i<5000; i++) {
                ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
                ctx.fillRect(Math.random()*1024, Math.random()*1024, 2, 2);
            }

            // Neon Design
            ctx.shadowBlur = 30;
            ctx.shadowColor = '#ccff00';
            ctx.fillStyle = '#ccff00';
            
            ctx.fillRect(470, 0, 84, 1024); // Main vertical stripe
            ctx.fillRect(0, 680, 1024, 140); // Horizontal band

            // Text
            ctx.shadowBlur = 0;
            ctx.save();
            ctx.translate(512, 512);
            ctx.rotate(-Math.PI/2);
            
            ctx.font = '900 150px "Oswald", sans-serif'; 
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.fillText("NEON FIZZ", 0, 25);
            
            ctx.font = '700 30px "Inter", sans-serif';
            ctx.fillStyle = '#000000';
            ctx.fillText("HYPER-HYDRATION // SYSTEM V2.0", 0, 225); // Inside the green band
            
            ctx.restore();

            const texture = new THREE.CanvasTexture(canvas);
            texture.anisotropy = 16;
            return texture;
        }


        // --- ASSET MANAGEMENT ---
        let model = null;
        let modelGroup = new THREE.Group(); // Container for rotation logic
        scene.add(modelGroup);

        const loader = new THREE.GLTFLoader();
        let loadStarted = false;

        function startLoading() {
            if(loadStarted) return;
            loadStarted = true;

            const safetyTimer = setTimeout(() => {
                if(!model) {
                    useFallbackModel();
                }
            }, 3000);

            loader.load(MODEL_URL, (gltf) => {
                clearTimeout(safetyTimer);
                model = gltf.scene;

                const box = new THREE.Box3().setFromObject(model);
                const size = box.getSize(new THREE.Vector3());
                const scaleFactor = 4.5 / size.y; 
                model.scale.set(scaleFactor, scaleFactor, scaleFactor);
                const center = box.getCenter(new THREE.Vector3());
                model.position.sub(center.multiplyScalar(scaleFactor)); 

                const customTexture = createBrandedTexture();
                model.traverse((o) => {
                    if (o.isMesh) {
                        o.castShadow = true;
                        o.receiveShadow = true;
                        o.material = new THREE.MeshStandardMaterial({
                            map: customTexture,
                            metalness: 0.8,
                            roughness: 0.35,
                            envMapIntensity: 1
                        });
                    }
                });

                modelGroup.add(model);
                finishLoading();
            }, 
            (xhr) => {
                if (xhr.total > 0) {
                    const percent = xhr.loaded / xhr.total;
                    document.getElementById('progress-bar').style.width = `${percent * 100}%`;
                }
            }, 
            (error) => {
                clearTimeout(safetyTimer);
                document.getElementById('error-msg').style.display = 'block';
                useFallbackModel();
            });
        }

        function useFallbackModel() {
            if(model) return;
            const customTexture = createBrandedTexture();
            const cylinderGeo = new THREE.CylinderGeometry(1.2, 1.2, 4.5, 64);
            const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 0.9, roughness: 0.2 });
            const labelMat = new THREE.MeshStandardMaterial({ map: customTexture, metalness: 0.4, roughness: 0.3 });
            const canMesh = new THREE.Mesh(cylinderGeo, [labelMat, aluminumMat, aluminumMat]);
            canMesh.rotation.y = Math.PI / 2; 
            
            // Add simple Tab
            const tabGeo = new THREE.BoxGeometry(0.6, 0.05, 0.9);
            const tabMesh = new THREE.Mesh(tabGeo, aluminumMat);
            tabMesh.position.set(0, 2.25, 0);
            
            const group = new THREE.Group();
            group.add(canMesh);
            group.add(tabMesh);
            
            model = group;
            modelGroup.add(model);
            finishLoading();
        }

        function finishLoading() {
            gsap.to('#loader', { opacity: 0, duration: 1, onComplete: () => {
                document.getElementById('loader').style.display = 'none';
                initAnimations();
            }});
        }

        startLoading();


        // --- ANIMATION LOOP ---
        const clock = new THREE.Clock();

        function animate() {
            requestAnimationFrame(animate);
            const time = clock.getElapsedTime();

            if (model) {
                // 1. Idle Float
                model.position.y += Math.sin(time) * 0.002;
                
                // 2. Mouse Look (PC Feature)
                // We rotate the GROUP based on mouse, while GSAP rotates the MODEL inside
                // This blends the two rotations cleanly
                modelGroup.rotation.y += (mouse.x * 0.5 - modelGroup.rotation.y) * 0.1;
                modelGroup.rotation.x += (mouse.y * 0.5 - modelGroup.rotation.x) * 0.1;
            }
            renderer.render(scene, camera);
        }
        animate();


        // --- SCROLLTRIGGER ANIMATIONS ---
        gsap.registerPlugin(ScrollTrigger);

        function initAnimations() {
            
            // INTRO
            gsap.to('.intro-anim', {
                y: 0,
                opacity: 1,
                duration: 1.5,
                stagger: 0.2,
                ease: 'power4.out'
            });

            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: "body",
                    start: "top top",
                    end: "bottom bottom",
                    scrub: 1.2 // Slightly smoother scrub for PC
                }
            });

            // RESPONSIVE POSITIONS
            const isDesktop = window.innerWidth > 768;
            const xOffset = isDesktop ? 4.5 : 2.5; // Push further out on PC to clear text

            // STAGE 1: Hero -> Ingredients (Can moves Right)
            // Note: We animate 'model' rotation directly, while 'modelGroup' handles mouse interaction
            tl.to(model.rotation, { y: Math.PI * 2, duration: 2, ease: "none" }, 0)
              .to(model.position, { x: xOffset, y: -0.5, z: 0, duration: 2, ease: "power1.inOut" }, 0)
              .to('.gs-reveal-left', { opacity: 1, y: 0, duration: 1 }, 0.5);

            // STAGE 2: Ingredients -> Design (Can moves Left)
            tl.to(model.rotation, { y: Math.PI * 4.5, x: 0.3, duration: 2, ease: "none" }, 2)
              .to(model.position, { x: -xOffset, y: 0.5, z: 1, duration: 2, ease: "power1.inOut" }, 2)
              .to('.gs-reveal-left', { opacity: 0, y: -50, duration: 0.5 }, 2)
              .to('.gs-reveal-right', { opacity: 1, y: 0, duration: 1 }, 2.5);

            // STAGE 3: Design -> CTA (Can Center Close-up)
            tl.to(model.rotation, { y: Math.PI * 8, x: 0, duration: 2, ease: "power2.inOut" }, 4)
              .to(model.position, { x: 0, y: 0, z: 7.5, duration: 2, ease: "power2.inOut" }, 4)
              .to('.gs-reveal-right', { opacity: 0, y: -50, duration: 0.5 }, 4)
              .to('.gs-scale', { opacity: 1, scale: 1, duration: 1 }, 4.5);
        }


        // --- RESIZE HANDLER ---
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            
            // Force refresh ScrollTrigger to recalculate if needed
            ScrollTrigger.refresh();
        });
