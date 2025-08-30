// 3D Snake Game for Babylon.js Playground
// Copy this entire code and paste it into https://playground.babylonjs.com/

// Create scene function
const createScene = function () {
    const scene = new BABYLON.Scene(engine);
    
    // Game variables
    let snake = { 
        head: null, 
        body: [], 
        direction: new BABYLON.Vector3(0, 0, 1), 
        speed: 0.1,
        bodyPositions: []
    };
    let food = null;
    let gameState = 'start'; // 'start', 'playing', 'gameOver'
    let score = 0;
    let boundarySize = 20;
    let keys = {};
    
    // Camera setup
    const camera = new BABYLON.ArcRotateCamera('camera', -Math.PI/2, Math.PI/2.5, 30, BABYLON.Vector3.Zero(), scene);
    camera.attachControls(canvas, true);
    camera.setTarget(BABYLON.Vector3.Zero());
    
    // Lighting
    const light = new BABYLON.HemisphericLight('light', new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.7;
    
    const directionalLight = new BABYLON.DirectionalLight('dirLight', new BABYLON.Vector3(-1, -1, -1), scene);
    directionalLight.intensity = 0.5;
    
    // Create boundary walls
    function createBoundaries() {
        const wallMaterial = new BABYLON.StandardMaterial('wallMaterial', scene);
        wallMaterial.diffuseColor = new BABYLON.Color3(0.2, 0.2, 0.8);
        wallMaterial.alpha = 0.3;
        
        // Create 6 walls (cube boundaries)
        const walls = [
            { pos: [0, boundarySize/2, 0], size: [boundarySize, 0.5, boundarySize] }, // Top
            { pos: [0, -boundarySize/2, 0], size: [boundarySize, 0.5, boundarySize] }, // Bottom
            { pos: [boundarySize/2, 0, 0], size: [0.5, boundarySize, boundarySize] }, // Right
            { pos: [-boundarySize/2, 0, 0], size: [0.5, boundarySize, boundarySize] }, // Left
            { pos: [0, 0, boundarySize/2], size: [boundarySize, boundarySize, 0.5] }, // Front
            { pos: [0, 0, -boundarySize/2], size: [boundarySize, boundarySize, 0.5] } // Back
        ];
        
        walls.forEach(wall => {
            const wallMesh = BABYLON.MeshBuilder.CreateBox('wall', {
                width: wall.size[0], 
                height: wall.size[1], 
                depth: wall.size[2]
            }, scene);
            wallMesh.position = new BABYLON.Vector3(wall.pos[0], wall.pos[1], wall.pos[2]);
            wallMesh.material = wallMaterial;
        });
    }
    
    // Create snake head
    function createSnakeHead() {
        if (snake.head) {
            snake.head.dispose();
        }
        
        const headMaterial = new BABYLON.StandardMaterial('headMaterial', scene);
        headMaterial.diffuseColor = new BABYLON.Color3(0, 1, 0); // Green
        
        snake.head = BABYLON.MeshBuilder.CreateSphere('snakeHead', {diameter: 1}, scene);
        snake.head.material = headMaterial;
        snake.head.position = new BABYLON.Vector3(0, 0, -5);
        
        // Reset snake body
        snake.body.forEach(segment => segment.dispose());
        snake.body = [];
        
        // Reset direction and add initial position to body trail
        snake.direction = new BABYLON.Vector3(0, 0, 1);
        snake.bodyPositions = [snake.head.position.clone()];
    }
    
    // Create food
    function createFood() {
        if (food) {
            food.dispose();
        }
        
        const foodMaterial = new BABYLON.StandardMaterial('foodMaterial', scene);
        foodMaterial.diffuseColor = new BABYLON.Color3(1, 0, 0); // Red
        foodMaterial.emissiveColor = new BABYLON.Color3(0.2, 0, 0);
        
        food = BABYLON.MeshBuilder.CreateSphere('food', {diameter: 0.8}, scene);
        food.material = foodMaterial;
        
        // Random position within boundaries
        food.position = new BABYLON.Vector3(
            (Math.random() - 0.5) * (boundarySize - 2),
            (Math.random() - 0.5) * (boundarySize - 2),
            (Math.random() - 0.5) * (boundarySize - 2)
        );
    }
    
    // Setup input handling
    function setupInput() {
        scene.actionManager = new BABYLON.ActionManager(scene);
        
        scene.actionManager.registerAction(new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnKeyDownTrigger, function (evt) {
            keys[evt.sourceEvent.key.toLowerCase()] = true;
            
            if (evt.sourceEvent.key === ' ') {
                evt.sourceEvent.preventDefault();
                if (gameState === 'start' || gameState === 'gameOver') {
                    startGame();
                }
            }
        }));
        
        scene.actionManager.registerAction(new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnKeyUpTrigger, function (evt) {
            keys[evt.sourceEvent.key.toLowerCase()] = false;
        }));
    }
    
    // Start game
    function startGame() {
        gameState = 'playing';
        score = 0;
        createSnakeHead();
        createFood();
        console.log('Game Started! Score:', score);
        console.log('Controls: WASD for movement, Q/E for up/down, SPACE to restart');
    }
    
    // Update snake direction based on input
    function updateSnakeDirection() {
        const turnSpeed = 0.05;
        let newDirection = snake.direction.clone();
        
        if (keys['a']) {
            newDirection.x -= turnSpeed;
        }
        if (keys['d']) {
            newDirection.x += turnSpeed;
        }
        if (keys['w']) {
            newDirection.z += turnSpeed;
        }
        if (keys['s']) {
            newDirection.z -= turnSpeed;
        }
        if (keys['q']) {
            newDirection.y += turnSpeed;
        }
        if (keys['e']) {
            newDirection.y -= turnSpeed;
        }
        
        // Normalize and smooth the direction change
        if (newDirection.length() > 0) {
            newDirection.normalize();
            snake.direction = BABYLON.Vector3.Lerp(snake.direction, newDirection, 0.1);
            snake.direction.normalize();
        }
    }
    
    // Update snake position
    function updateSnakePosition() {
        if (!snake.head) return;
        
        // Move head
        snake.head.position.addInPlace(snake.direction.scale(snake.speed));
        
        // Store head position for body segments
        snake.bodyPositions.unshift(snake.head.position.clone());
        
        // Limit body positions array to current snake length
        if (snake.bodyPositions.length > (snake.body.length + 1) * 10) {
            snake.bodyPositions = snake.bodyPositions.slice(0, (snake.body.length + 1) * 10);
        }
        
        // Update body segments
        for (let i = 0; i < snake.body.length; i++) {
            const posIndex = (i + 1) * 8; // Spacing between segments
            if (snake.bodyPositions[posIndex]) {
                snake.body[i].position = snake.bodyPositions[posIndex].clone();
            }
        }
    }
    
    // Check collisions
    function checkCollisions() {
        if (!snake.head) return;
        
        const headPos = snake.head.position;
        
        // Check boundary collisions
        if (Math.abs(headPos.x) > boundarySize/2 - 0.5 || 
            Math.abs(headPos.y) > boundarySize/2 - 0.5 || 
            Math.abs(headPos.z) > boundarySize/2 - 0.5) {
            gameOver();
            return;
        }
        
        // Check food collision
        if (food && BABYLON.Vector3.Distance(headPos, food.position) < 1) {
            eatFood();
        }
        
        // Check self collision
        for (let segment of snake.body) {
            if (BABYLON.Vector3.Distance(headPos, segment.position) < 0.8) {
                gameOver();
                return;
            }
        }
    }
    
    // Handle food consumption
    function eatFood() {
        score += 10;
        console.log('Food eaten! Score:', score, 'Length:', snake.body.length + 1);
        
        // Add new body segment
        const segmentMaterial = new BABYLON.StandardMaterial('segmentMaterial', scene);
        segmentMaterial.diffuseColor = new BABYLON.Color3(0, 0.7, 0); // Dark green
        
        const segment = BABYLON.MeshBuilder.CreateSphere('bodySegment', {diameter: 0.9}, scene);
        segment.material = segmentMaterial;
        snake.body.push(segment);
        
        // Create new food
        createFood();
    }
    
    // Update camera to follow snake
    function updateCamera() {
        if (!snake.head) return;
        
        const targetPos = snake.head.position.add(snake.direction.scale(-15));
        targetPos.y += 5;
        camera.position = BABYLON.Vector3.Lerp(camera.position, targetPos, 0.02);
        camera.setTarget(snake.head.position);
    }
    
    // Game over
    function gameOver() {
        gameState = 'gameOver';
        console.log('GAME OVER! Final Score:', score, 'Final Length:', snake.body.length + 1);
        console.log('Press SPACE to restart');
    }
    
    // Initialize game
    createBoundaries();
    setupInput();
    createSnakeHead();
    createFood();
    
    // Game loop
    scene.registerBeforeRender(function () {
        if (gameState === 'playing') {
            updateSnakeDirection();
            updateSnakePosition();
            checkCollisions();
            updateCamera();
        }
    });
    
    // Start message
    console.log('3D Snake Game Loaded!');
    console.log('Press SPACE to start');
    console.log('Controls: WASD for horizontal movement, Q/E for up/down');
    
    return scene;
};

// Standard playground setup
const engine = new BABYLON.Engine(canvas, true);
const scene = createScene();

engine.runRenderLoop(function () {
    scene.render();
});

window.addEventListener("resize", function () {
    engine.resize();
});