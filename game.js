
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// =====================================
// 🌸 FAIRY BLOOM CAFE
// COMPLETE 3D GAME
// =====================================

// GAME CONTAINER
const container = document.getElementById("game-container");

if (!container) {
    throw new Error("Missing game-container in index.html");
}

// =====================================
// SCENE AND CAMERA
// =====================================

const scene = new THREE.Scene();

scene.background = new THREE.Color("#eadcf7");
scene.fog = new THREE.Fog("#eadcf7", 18, 45);

const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

container.prepend(renderer.domElement);

// =====================================
// GAME DATA
// =====================================

const game = {
    coins: 50,
    level: 1,
    room: 1,
    outfit: 0,
    wings: 0,

    inventory: {
        strawberries: 5,
        milk: 5,
        flour: 5,
        sugar: 5,
        flowers: 3,
        cakes: 0,
        cupcakes: 0,
        milkshakes: 0
    }
};

const outfits = [
    "#ff8cbe",
    "#aa96ff",
    "#82d2af",
    "#ffd26e"
];

const roomNames = [
    "Flower Cafe",
    "Fairy Garden",
    "Bunny Bakery"
];

let furniture = [];
let customers = [];

let customerTimer = 0;
let fairyFloat = 0;
let wingFlap = 0;

let message = "Welcome to Fairy Bloom Cafe!";

// =====================================
// USER INTERFACE HELPERS
// =====================================

function showMessage(text) {
    message = text;

    const element = document.getElementById("fairy-message");

    if (element) {
        element.textContent = text;
    }
}

function updateCoins() {
    const element = document.getElementById("coins");

    if (element) {
        element.textContent = `💗 Coins: ${game.coins}`;
    }
}

function updateRoomDisplay() {
    const element = document.getElementById("room-name");

    if (element) {
        element.textContent = `🌸 ${roomNames[game.room - 1]}`;
    }
}

function updateInventory() {
    const element = document.getElementById("inventory");

    if (!element) return;

    element.innerHTML = Object.entries(game.inventory)
        .map(([item, amount]) =>
            `<div>${item}: ${amount}</div>`
        )
        .join("");
}

// =====================================
// SAVE AND LOAD
// =====================================

function saveGame() {
    const furniturePositions = furniture.map(item => ({
        x: item.position.x,
        z: item.position.z
    }));

    const saveData = {
        ...game,
        inventory: { ...game.inventory },
        furniture: furniturePositions
    };

    try {
        localStorage.setItem(
            "fairyBloomSave",
            JSON.stringify(saveData)
        );

        showMessage("Your magical cafe has been saved! 💗");
    } catch (error) {
        console.error("Save failed:", error);
        showMessage("Couldn't save your game!");
    }
}

function loadGame() {
    const saved = localStorage.getItem("fairyBloomSave");

    if (!saved) return;

    try {
        const data = JSON.parse(saved);

        game.coins = data.coins ?? 50;
        game.level = data.level ?? 1;
        game.room = THREE.MathUtils.clamp(data.room ?? 1, 1, 3);
        game.outfit = data.outfit ?? 0;
        game.wings = data.wings ?? 0;

        if (data.inventory) {
            Object.assign(game.inventory, data.inventory);
        }

        if (Array.isArray(data.furniture)) {
            data.furniture.forEach(item => {
                if (
                    Number.isFinite(item.x) &&
                    Number.isFinite(item.z)
                ) {
                    const decoration = createFlower(
                        item.x,
                        item.z,
                        "#ff91c7"
                    );

                    furniture.push(decoration);
                }
            });
        }

    } catch (error) {
        console.error("Save could not be loaded:", error);
    }
}

// =====================================
// LIGHTING
// =====================================

const ambient = new THREE.HemisphereLight(
    "#ffffff",
    "#b99ac8",
    2
);

scene.add(ambient);

const sunlight = new THREE.DirectionalLight(
    "#fff3dc",
    3
);

sunlight.position.set(-6, 12, 8);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);

scene.add(sunlight);

// =====================================
// MATERIALS
// =====================================

function material(color, extra = {}) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness: 0.75,
        ...extra
    });
}

const pink = material("#ffb9d9");
const palePink = material("#ffe4ef");
const purple = material("#c7a9e8");
const lavender = material("#e0cff5");
const white = material("#fffafc");
const wood = material("#b98268");
const darkWood = material("#855b54");
const gold = material("#ffd36e");
const green = material("#9dca9a");
const brown = material("#8e604e");

// =====================================
// 🏡 3D CAFE FLOOR
// =====================================

function addBox(name, x, y, z, sx, sy, sz, mat) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz),
        mat
    );

    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);

    return mesh;
}

function addSphere(x, y, z, sx, sy, sz, mat, parent = scene) {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 24, 18),
        mat
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}

function addCylinder(x, y, z, radius, height, mat, parent = scene) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, height, 24),
        mat
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}

// =====================================
// FLOOR
// =====================================

addBox(
    "Cafe floor",
    0, -0.25, 0,
    18, 0.5, 18,
    palePink
);

for (let x = -8; x <= 8; x += 2) {
    for (let z = -8; z <= 8; z += 2) {
        addBox(
            "Floor tile",
            x, 0.012, z,
            1.95, 0.025, 1.95,
            (x + z) % 4 === 0 ? palePink : white
        );
    }
}

// =====================================
// WALLS AND WINDOWS
// =====================================

addBox(
    "Back wall",
    0, 3, -9,
    18, 6, 0.4,
    lavender
);

addBox(
    "Left wall",
    -9, 3, 0,
    0.4, 6, 18,
    purple
);

for (const x of [-5, 0, 5]) {
    addBox(
        "Window",
        x, 3.5, -8.76,
        2.5, 2.1, 0.08,
        material("#bce9f3")
    );

    addBox(
        "Window frame",
        x, 3.5, -8.68,
        2.65, 0.12, 0.12,
        white
    );

    addBox(
        "Window side frame",
        x - 1.3, 3.5, -8.65,
        0.12, 2.2, 0.12,
        white
    );

    addBox(
        "Window side frame",
        x + 1.3, 3.5, -8.65,
        0.12, 2.2, 0.12,
        white
    );
}

// =====================================
// 🌸 CAFE COUNTER
// =====================================

function createCounter() {
    addBox(
        "Counter body",
        0, 0.8, -3,
        6, 1.6, 1.5,
        pink
    );

    addBox(
        "Counter top",
        0, 1.7, -3,
        6.3, 0.2, 1.5,
        wood
    );

    addBox(
        "Counter front",
        0, 0.9, -2.2,
        5.5, 1.1, 0.12,
        palePink
    );

    for (let x = -2; x <= 2; x += 1) {
        addSphere(
            x, 1, -2.05,
            0.12, 0.12, 0.12,
            gold
        );
    }

    // Cake display
    addCylinder(-1.5, 1.95, -3, 0.75, 0.12, white);
    addCylinder(-1.5, 2.15, -3, 0.48, 0.35, pink);

    addSphere(
        -1.5, 2.35, -3,
        0.5, 0.12, 0.5,
        palePink
    );

    addSphere(
        -1.5, 2.5, -3,
        0.13, 0.16, 0.13,
        material("#f45c91")
    );

    // Cups
    for (let x = 1; x <= 2; x++) {
        addCylinder(
            x, 2.05, -3,
            0.2, 0.5,
            white
        );
    }
}

createCounter();

// =====================================
// 🌷 TABLES
// =====================================

function createTable(x, z) {
    const table = new THREE.Group();

    addCylinder(
        0, 1.1, 0,
        0.95, 0.18,
        wood,
        table
    );

    addCylinder(
        0, 0.55, 0,
        0.13, 1.1,
        darkWood,
        table
    );

    addCylinder(
        0, 0.08, 0,
        0.65, 0.12,
        darkWood,
        table
    );

    table.position.set(x, 0, z);
    scene.add(table);

    return table;
}

// =====================================
// 🪑 CHAIRS
// =====================================

function createChair(x, z) {
    const chair = new THREE.Group();

    addBox(
        "Chair seat",
        0, 0.55, 0,
        0.9, 0.18, 0.9,
        pink
    );

    addBox(
        "Chair back",
        0, 1.05, -0.38,
        0.9, 1, 0.15,
        purple
    );

    for (const dx of [-0.32, 0.32]) {
        for (const dz of [-0.32, 0.32]) {
            addBox(
                "Chair leg",
                dx, 0.25, dz,
                0.12, 0.5, 0.12,
                wood
            );
        }
    }

    chair.position.set(x, 0, z);
    scene.add(chair);

    return chair;
}

// Cafe seating
createTable(-5, 2);
createChair(-5, 3.3);
createChair(-5, 0.7);

createTable(5, 2);
createChair(5, 3.3);
createChair(5, 0.7);

// =====================================
// 🌼 MAGICAL FLOWER POTS
// =====================================

function createFlower(x, z, color = "#ff8fbd") {
    const flower = new THREE.Group();

    addCylinder(
        0, 0.35, 0,
        0.35, 0.65,
        wood,
        flower
    );

    addCylinder(
        0, 0.7, 0,
        0.12, 0.5,
        green,
        flower
    );

    addSphere(
        0, 1, 0,
        0.2, 0.2, 0.2,
        material(color),
        flower
    );

    for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;

        addSphere(
            Math.cos(angle) * 0.3,
            1,
            Math.sin(angle) * 0.3,
            0.17, 0.17, 0.17,
            material(color),
            flower
        );
    }

    flower.position.set(x, 0, z);
    scene.add(flower);

    return flower;
}

// Starting flowers
createFlower(-7, -5);
createFlower(7, -5);
createFlower(-7, 6);
createFlower(7, 6);

// =====================================
// 🧚 FAIRY CHARACTER
// =====================================

const fairy = new THREE.Group();

scene.add(fairy);


// =====================================
// 🦵 ANIMATED FAIRY LEGS
// =====================================

const fairyLegs = [];

for (const side of [-1, 1]) {
    const leg = new THREE.Group();

    const legMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.6, 16),
        material("#f8d5bc")
    );

    // Hang the leg below its hip pivot
    legMesh.position.y = -0.3;
    legMesh.castShadow = true;

    leg.add(legMesh);

    // Position pivot at the hip
    leg.position.set(side * 0.18, 0.35, 0);

    fairy.add(leg);
    fairyLegs.push(leg);
}


// Dress
const dress = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.2, 32),
    pink
);

dress.position.y = 1.25;
dress.castShadow = true;
fairy.add(dress);

// Body
addSphere(
    0, 1.8, 0,
    0.38, 0.48, 0.3,
    material("#f8d5bc"),
    fairy
);

// Head
addSphere(
    0, 2.55, 0,
    0.48, 0.48, 0.43,
    material("#ffe0c9"),
    fairy
);

// Hair
addSphere(
    0, 2.8, -0.1,
    0.5, 0.38, 0.45,
    brown,
    fairy
);

// Hair fringe
addSphere(
    0, 2.9, 0.25,
    0.38, 0.2, 0.2,
    brown,
    fairy
);

// Eyes
addSphere(
    -0.17, 2.57, 0.4,
    0.045, 0.07, 0.035,
    darkWood,
    fairy
);

addSphere(
    0.17, 2.57, 0.4,
    0.045, 0.07, 0.035,
    darkWood,
    fairy
);

// Smile
addSphere(
    0, 2.38, 0.4,
    0.07, 0.025, 0.025,
    material("#ed829e"),
    fairy
);


// =====================================
// 💗 ANIMATED FAIRY ARMS
// =====================================

const skin = material("#ffe0c9");
const fairyArms = [];

for (const side of [-1, 1]) {
    const arm = new THREE.Group();

    const armMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.075, 0.75, 16),
        skin
    );

    armMesh.position.y = -0.375;
    armMesh.castShadow = true;

    arm.add(armMesh);

    // Shoulder pivot
    arm.position.set(side * 0.42, 1.95, 0);

    fairy.add(arm);
    fairyArms.push(arm);
}


// =====================================
// 🦋 FAIRY WINGS
// =====================================

const wingMaterial = new THREE.MeshStandardMaterial({
    color: "#d5dfff",
    transparent: true,
    opacity: 0.75,
    roughness: 0.3
});

const wings = [];

for (const side of [-1, 1]) {
    const wing = new THREE.Group();

    addSphere(
        side * 0.45, 2, -0.25,
        0.4, 0.75, 0.12,
        wingMaterial,
        wing
    );

    addSphere(
        side * 0.65, 1.75, -0.25,
        0.3, 0.48, 0.1,
        wingMaterial,
        wing
    );

    fairy.add(wing);
    wings.push(wing);
}

fairy.position.set(0, 0, 1);
fairy.rotation.y = Math.PI;

// =====================================
// 🚶 FAIRY MOVEMENT
// =====================================

const keys = {};

const moveSpeed = 0.09;

window.addEventListener("keydown", (event) => {
    keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
});


let walkTime = 0;
let fairyMoving = false;


let walkTime = 0;
let fairyMoving = false;

function moveFairy() {
    let moveX = 0;
    let moveZ = 0;

    if (keys["w"] || keys["arrowup"]) moveZ -= 1;
    if (keys["s"] || keys["arrowdown"]) moveZ += 1;
    if (keys["a"] || keys["arrowleft"]) moveX -= 1;
    if (keys["d"] || keys["arrowright"]) moveX += 1;

    const moving = moveX !== 0 || moveZ !== 0;

    if (moving) {
        const length = Math.hypot(moveX, moveZ);

        moveX /= length;
        moveZ /= length;

        fairy.position.x += moveX * moveSpeed;
        fairy.position.z += moveZ * moveSpeed;

        fairy.rotation.y = Math.atan2(moveX, moveZ);

        walkTime += 0.14;

        const swing = Math.sin(walkTime) * 0.65;

        fairyLegs[0].rotation.x = swing;
        fairyLegs[1].rotation.x = -swing;

        fairyArms[0].rotation.x = -swing * 0.7;
        fairyArms[1].rotation.x = swing * 0.7;

        fairy.position.y =
            fairyStartY + Math.abs(Math.sin(walkTime * 2)) * 0.045;

    } else {
        fairyLegs.forEach(leg => {
            leg.rotation.x = THREE.MathUtils.damp(
                leg.rotation.x, 0, 10, 1 / 60
            );
        });

        fairyArms.forEach(arm => {
            arm.rotation.x = THREE.MathUtils.damp(
                arm.rotation.x, 0, 10, 1 / 60
            );
        });

        fairy.position.y = THREE.MathUtils.damp(
            fairy.position.y,
            fairyStartY,
            8,
            1 / 60
        );
    }

    fairy.position.x = THREE.MathUtils.clamp(
        fairy.position.x, -8, 8
    );

    fairy.position.z = THREE.MathUtils.clamp(
        fairy.position.z, -8, 8
    );

    return moving;
}


// =====================================
// 👗 OUTFIT CUSTOMIZATION
// =====================================

function changeOutfit(index) {
    game.outfit = index % outfits.length;

    dress.material = material(outfits[game.outfit]);

    showMessage("Your fairy has a new outfit! ✨");
}

function changeWings() {
    game.wings = (game.wings + 1) % 4;

    const wingColors = [
        "#d5dfff",
        "#ffc6e7",
        "#c7ffe3",
        "#e6c7ff"
    ];

    wingMaterial.color.set(wingColors[game.wings]);

    showMessage("Your fairy has magical new wings! 🦋");
}

// =====================================
// ✨ FAIRY ANIMATIONS
// =====================================

const fairyStartY = fairy.position.y;

function animateFairy(time, moving) {
    if (moving) {
        walkTime += 0.14;

        const swing = Math.sin(walkTime) * 0.65;

        // Opposite leg movement
        fairyLegs[0].rotation.x = swing;
        fairyLegs[1].rotation.x = -swing;

        // Arms swing opposite to legs
        fairyArms[0].rotation.x = -swing * 0.7;
        fairyArms[1].rotation.x = swing * 0.7;

        // Gentle walking bounce
        fairy.position.y =
            fairyStartY + Math.abs(Math.sin(walkTime * 2)) * 0.045;

    } else {
        // Relaxed standing position
        fairyLegs.forEach(leg => {
            leg.rotation.x = THREE.MathUtils.damp(
                leg.rotation.x, 0, 10, 1 / 60
            );
        });

        fairyArms.forEach(arm => {
            arm.rotation.x = THREE.MathUtils.damp(
                arm.rotation.x, 0, 10, 1 / 60
            );
        });

        fairy.position.y = THREE.MathUtils.damp(
            fairy.position.y,
            fairyStartY,
            8,
            1 / 60
        );
    }

    // Wing animation
    const wingFlap = Math.sin(time * 0.008) * 0.15;

    wings.forEach((wing, index) => {
        wing.rotation.z =
            (index === 0 ? -1 : 1) * wingFlap;
    });
}


// =====================================
// 🐰 CUSTOMER CHARACTERS
// =====================================

function createCustomer(type = "bunny") {
    const customer = new THREE.Group();

    const fur = material(
        type === "bunny" ? "#fff5ed" : "#f3c3d5"
    );

    // Body
    addSphere(
        0, 0.85, 0,
        0.42, 0.52, 0.38,
        fur,
        customer
    );

    // Head
    addSphere(
        0, 1.65, 0,
        0.48, 0.45, 0.43,
        fur,
        customer
    );

    // Ears
    if (type === "bunny") {
        addSphere(
            -0.23, 2.2, 0,
            0.14, 0.5, 0.13,
            fur,
            customer
        );

        addSphere(
            0.23, 2.2, 0,
            0.14, 0.5, 0.13,
            fur,
            customer
        );

    } else {
        const leftEar = new THREE.Mesh(
            new THREE.ConeGeometry(0.22, 0.55, 4),
            fur
        );

        leftEar.position.set(-0.32, 2.05, 0);
        customer.add(leftEar);

        const rightEar = leftEar.clone();
        rightEar.position.x = 0.32;

        customer.add(rightEar);
    }

    // Eyes
    addSphere(
        -0.17, 1.68, 0.4,
        0.045, 0.065, 0.03,
        darkWood,
        customer
    );

    addSphere(
        0.17, 1.68, 0.4,
        0.045, 0.065, 0.03,
        darkWood,
        customer
    );

    // Nose
    addSphere(
        0, 1.53, 0.43,
        0.07, 0.05, 0.04,
        material("#ed91ad"),
        customer
    );

    // Feet
    addSphere(
        -0.2, 0.2, 0.1,
        0.17, 0.13, 0.2,
        white,
        customer
    );

    addSphere(
        0.2, 0.2, 0.1,
        0.17, 0.13, 0.2,
        white,
        customer
    );

    customer.userData.type = type;
    customer.userData.targetX = 0;

    scene.add(customer);

    return customer;
}

// =====================================
// 🐰 CUSTOMER SPAWNING
// =====================================

function spawnCustomer() {
    if (customers.length >= 3) return;

    const type = Math.random() > 0.5
        ? "bunny"
        : "kitten";

    const customer = createCustomer(type);

    customer.position.set(-7, 0, 3);

    customer.userData.targetX =
        -2 + customers.length * 2;

    customers.push(customer);

    showMessage(
        `A cute ${type} has arrived at the cafe!`
    );
}

// =====================================
// 🐾 CUSTOMER ANIMATIONS
// =====================================

function animateCustomers() {
    customers.forEach((customer, index) => {
        const target = customer.userData.targetX;

        if (customer.position.x < target) {
            customer.position.x += 0.025;
        }

        customer.position.y =
            Math.abs(
                Math.sin(Date.now() * 0.004 + index)
            ) * 0.06;

        customer.rotation.y =
            Math.sin(Date.now() * 0.002 + index) * 0.08;
    });
}

// =====================================
// 🍰 BAKING SYSTEM
// =====================================

function bake(recipe) {
    const inv = game.inventory;

    if (recipe === 1) {
        if (inv.strawberries >= 2 && inv.flour >= 2) {
            inv.strawberries -= 2;
            inv.flour -= 2;
            inv.cakes++;

            showMessage("You baked a strawberry cake! 🍓");
        } else {
            showMessage("Not enough ingredients!");
        }
    }

    else if (recipe === 2) {
        if (inv.flour >= 1 && inv.sugar >= 1) {
            inv.flour--;
            inv.sugar--;
            inv.cupcakes++;

            showMessage("You baked a pink cupcake! 🧁");
        } else {
            showMessage("Not enough ingredients!");
        }
    }

    else if (recipe === 3) {
        if (inv.strawberries >= 1 && inv.milk >= 1) {
            inv.strawberries--;
            inv.milk--;
            inv.milkshakes++;

            showMessage("You made a strawberry milkshake! 🍓");
        } else {
            showMessage("Not enough ingredients!");
        }
    }

    updateInventory();
}

// =====================================
// 💗 SERVING CUSTOMERS
// =====================================

function serveCustomer() {
    if (customers.length === 0) {
        showMessage("No customers waiting!");
        return;
    }

    const inv = game.inventory;

    if (inv.cakes > 0) {
        inv.cakes--;
    } else if (inv.cupcakes > 0) {
        inv.cupcakes--;
    } else if (inv.milkshakes > 0) {
        inv.milkshakes--;
    } else {
        showMessage("Bake something first!");
        return;
    }

    game.coins += 20;

    const customer = customers.shift();

    scene.remove(customer);

    updateCoins();
    updateInventory();

    showMessage("Customer served! +20 coins! 💗");
}

// =====================================
// 🌷 FURNITURE DECORATING
// =====================================

function buyDecoration() {
    if (game.coins < 15) {
        showMessage("You need 15 coins!");
        return;
    }

    game.coins -= 15;

    const decoration = createFlower(
        Math.random() * 10 - 5,
        Math.random() * 10 - 5,
        "#ff91c7"
    );

    furniture.push(decoration);

    updateCoins();

    showMessage("New magical flower decoration! 🌸");
}

// =====================================
// 🏡 ROOM UNLOCKING
// =====================================

function unlockRoom() {
    if (game.room >= 3) {
        showMessage("All rooms are unlocked!");
        return;
    }

    const cost = game.room * 100;

    if (game.coins < cost) {
        showMessage(`You need ${cost} coins!`);
        return;
    }

    game.coins -= cost;
    game.room++;

    updateCoins();
    updateRoomDisplay();

    saveGame();

    showMessage(
        `${roomNames[game.room - 1]} unlocked! 🏡`
    );
}

// =====================================
// 🎒 INVENTORY PANEL
// =====================================

function openInventory() {
    updateInventory();

    const panel = document.getElementById("fairy-panel");

    if (panel) {
        panel.style.display = "block";
    }
}

// =====================================
// 🏡 GAME PANEL
// =====================================

function openPanel() {
    const panel = document.getElementById("fairy-panel");

    if (panel) {
        panel.style.display = "block";
    }

    updateInventory();
}

function closePanel() {
    const panel = document.getElementById("fairy-panel");

    if (panel) {
        panel.style.display = "none";
    }
}

// =====================================
// 💾 SAVE KEYBOARD SHORTCUT
// =====================================

window.addEventListener("keydown", (event) => {
    if (event.target.tagName === "INPUT") return;

    if (event.key === "1") changeOutfit(0);
    if (event.key === "2") changeOutfit(1);
    if (event.key === "3") changeOutfit(2);
    if (event.key === "4") changeOutfit(3);


    if (event.key.toLowerCase() === "s") {
        saveGame();
    }
});

// =====================================
// 🌸 GAME INTERFACE
// =====================================

const gameUI = document.createElement("div");

gameUI.id = "fairy-game-ui";

gameUI.innerHTML = `
    <div id="fairy-topbar">
        <span id="coins">💗 Coins: 50</span>
        <span id="room-name">🌸 Flower Cafe</span>
    </div>

    <div id="fairy-message">
        Welcome to Fairy Bloom Cafe!
    </div>

    <div id="fairy-menu">
        <button id="cafe-button">🏡 Cafe</button>
        <button id="bake-button">🧁 Bake</button>
        <button id="inventory-button">🎒 Inventory</button>
        <button id="fairy-button">🧚 Fairy</button>
        <button id="decorate-button">🌷 Decorate</button>
        <button id="rooms-button">🏠 Rooms</button>
        <button id="save-button">💾 Save</button>
    </div>

    <div id="fairy-panel">
        <h2 id="panel-title">🧁 Fairy Bakery</h2>

        <div id="baking-options">
            <button id="bake-cake">Bake Strawberry Cake</button>
            <button id="bake-cupcake">Bake Pink Cupcake</button>
            <button id="bake-milkshake">Make Milkshake</button>
            <button id="serve-customer">Serve Customer</button>
        </div>

        <h3>🎒 Inventory</h3>
        <div id="inventory"></div>

        <div id="fairy-options">
            <button id="outfit-button">Change Outfit</button>
            <button id="wings-button">Change Wings</button>
        </div>

        <button id="close-panel">Close</button>
    </div>

    <div id="camera-controls">
        <button id="zoom-in">＋ Zoom</button>
        <button id="zoom-out">－ Zoom</button>
        <button id="rotate-left">↶ Rotate</button>
        <button id="rotate-right">↷ Rotate</button>
    </div>
`;

document.body.appendChild(gameUI);

// =====================================
// 🎨 INTERFACE STYLING
// =====================================

const style = document.createElement("style");

style.textContent = `
    #fairy-game-ui {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 10;
        font-family: "Trebuchet MS", sans-serif;
        color: #784b70;
    }

    #fairy-game-ui button {
        pointer-events: auto;
        border: 2px solid white;
        border-radius: 14px;
        padding: 12px 15px;
        background: #ffb9d9;
        color: #784b70;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 3px 8px #8e648055;
    }

    #fairy-game-ui button:hover {
        background: #e7c8ff;
        transform: translateY(-2px);
    }

    #fairy-topbar {
        position: absolute;
        top: 15px;
        left: 15px;
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
    }

    #fairy-topbar span,
    #fairy-message {
        background: rgba(255,255,255,0.92);
        padding: 13px 18px;
        border-radius: 18px;
        font-weight: bold;
        box-shadow: 0 3px 12px #b98eae55;
    }

    #fairy-message {
        position: absolute;
        top: 85px;
        left: 15px;
        font-size: 14px;
        max-width: 85%;
    }

    #fairy-menu {
        position: absolute;
        bottom: 15px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 8px;
        width: min(95%, 750px);
        pointer-events: auto;
    }

    #fairy-panel {
        display: none;
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: min(90%, 400px);
        max-height: 75vh;
        overflow-y: auto;
        padding: 22px;
        box-sizing: border-box;
        background: #fff5fb;
        border: 3px solid #e8b8dc;
        border-radius: 24px;
        text-align: center;
        pointer-events: auto;
        box-shadow: 0 8px 30px #784b7044;
    }

    #fairy-panel h2 {
        margin-bottom: 18px;
    }

    #fairy-panel h3 {
        margin-top: 18px;
    }

    #fairy-panel button {
        margin: 5px;
    }

    #inventory {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin: 15px 0;
    }

    #inventory div {
        background: #fce5f0;
        border-radius: 10px;
        padding: 9px;
    }

    #camera-controls {
        position: absolute;
        right: 15px;
        top: 115px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        pointer-events: auto;
    }

    #camera-controls button {
        background: rgba(255,255,255,0.92);
    }

    @media (max-width: 600px) {
        #fairy-menu {
            bottom: 8px;
            gap: 5px;
        }

        #fairy-menu button {
            padding: 9px;
            font-size: 11px;
        }

        #fairy-topbar {
            top: 8px;
            left: 8px;
            font-size: 12px;
        }

        #fairy-message {
            top: 65px;
            left: 8px;
            font-size: 11px;
        }

        #camera-controls {
            right: 8px;
            top: 105px;
        }

        #camera-controls button {
            padding: 9px;
            font-size: 11px;
        }
    }
`;

document.head.appendChild(style);

// =====================================
// 🖱️ BUTTON CONNECTIONS
// =====================================

document.getElementById("bake-button").onclick = () => {
    openPanel();
    document.getElementById("panel-title").textContent =
        "🧁 Fairy Bakery";

    document.getElementById("baking-options").style.display = "block";
    document.getElementById("fairy-options").style.display = "none";
};

document.getElementById("inventory-button").onclick = () => {
    openPanel();

    document.getElementById("panel-title").textContent =
        "🎒 Fairy Inventory";

    document.getElementById("baking-options").style.display = "none";
    document.getElementById("fairy-options").style.display = "none";
};

document.getElementById("fairy-button").onclick = () => {
    openPanel();

    document.getElementById("panel-title").textContent =
        "🧚 Fairy Customization";

    document.getElementById("baking-options").style.display = "none";
    document.getElementById("fairy-options").style.display = "block";
};

document.getElementById("cafe-button").onclick = () => {
    closePanel();
    showMessage("Welcome back to your cafe! 🌸");
};

document.getElementById("close-panel").onclick = closePanel;

document.getElementById("bake-cake").onclick = () => bake(1);
document.getElementById("bake-cupcake").onclick = () => bake(2);
document.getElementById("bake-milkshake").onclick = () => bake(3);

document.getElementById("serve-customer").onclick = serveCustomer;

document.getElementById("outfit-button").onclick = () => {
    changeOutfit((game.outfit + 1) % outfits.length);
};

document.getElementById("wings-button").onclick = changeWings;

document.getElementById("decorate-button").onclick = buyDecoration;

document.getElementById("rooms-button").onclick = unlockRoom;

document.getElementById("save-button").onclick = saveGame;

// =====================================
// 🎥 CAMERA
// =====================================

camera.position.set(13, 12, 16);
camera.lookAt(0, 2, 0);

let cameraAngle = Math.PI / 4;
let cameraHeight = 12;
let cameraDistance = 21;

function updateCamera() {
    camera.position.x =
        Math.sin(cameraAngle) * cameraDistance;

    camera.position.z =
        Math.cos(cameraAngle) * cameraDistance;

    camera.position.y = cameraHeight;

    camera.lookAt(0, 2, 0);
}

// =====================================
// 🔍 CAMERA BUTTONS
// =====================================

document.getElementById("zoom-in").onclick = () => {
    cameraDistance = Math.max(10, cameraDistance - 2);
    updateCamera();
};

document.getElementById("zoom-out").onclick = () => {
    cameraDistance = Math.min(32, cameraDistance + 2);
    updateCamera();
};

document.getElementById("rotate-left").onclick = () => {
    cameraAngle -= 0.3;
    updateCamera();
};

document.getElementById("rotate-right").onclick = () => {
    cameraAngle += 0.3;
    updateCamera();
};

// =====================================
// 🖱️ MOUSE AND TOUCH CAMERA
// =====================================

let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

renderer.domElement.addEventListener("pointerdown", event => {
    dragging = true;

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener("pointermove", event => {
    if (!dragging) return;

    const difference = event.clientX - lastMouseX;

    cameraAngle -= difference * 0.008;

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    updateCamera();
});

renderer.domElement.addEventListener("pointerup", () => {
    dragging = false;
});

renderer.domElement.addEventListener("pointercancel", () => {
    dragging = false;
});

// Zoom with mouse wheel
renderer.domElement.addEventListener("wheel", event => {
    cameraDistance += event.deltaY * 0.015;

    cameraDistance = THREE.MathUtils.clamp(
        cameraDistance,
        10,
        32
    );

    updateCamera();
}, { passive: true });

// =====================================
// 📱 SCREEN RESIZING
// =====================================

window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// =====================================
// 💾 LOAD GAME
// =====================================

loadGame();

changeOutfit(game.outfit);

if (game.wings > 0) {
    wingMaterial.color.set([
        "#d5dfff",
        "#ffc6e7",
        "#c7ffe3",
        "#e6c7ff"
    ][game.wings]);
}

updateCoins();
updateInventory();
updateRoomDisplay();

// =====================================
// 🌟 MAIN GAME LOOP
// =====================================

let lastTime = 0;

function animate(time) {
    requestAnimationFrame(animate);

    customerTimer += Math.min(
        (time - lastTime) / 1000,
        0.05
    );

    lastTime = time;

    if (customerTimer >= 8) {
        customerTimer = 0;
        spawnCustomer();
    }

const moving = moveFairy();

animateFairy(time, moving);
animateCustomers();

renderer.render(scene, camera);
}

// =====================================
// 🚀 START GAME
// =====================================

updateCamera();

requestAnimationFrame(animate);

showMessage("Welcome to Fairy Bloom Cafe! 🌸");
