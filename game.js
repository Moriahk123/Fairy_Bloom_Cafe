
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
const raycaster = new THREE.Raycaster();
const pointerPosition = new THREE.Vector2();
const interactiveMeshes = [];
const outstandingPayments = [];
let cashRegisterLabel = null;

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
    hair: 0,
    hairStyle: 0,
    skin: 0,
    storeOpen: false,

    inventory: {
        strawberries: 5,
        milk: 5,
        flour: 5,
        sugar: 5,
        honey: 3,
        lemons: 3,
        flowers: 3,
        cakes: 0,
        cupcakes: 0,
        milkshakes: 0,
        cookies: 0,
        lemonades: 0
    },
    appliances: {
        oven: false,
        blender: false
    }
};

const outfits = [
    "#ff8cbe",
    "#aa96ff",
    "#82d2af",
    "#ffd26e"
];

const hairColors = [
    { name: "Chestnut", color: "#8e604e" },
    { name: "Blonde", color: "#d4a85f" },
    { name: "Black", color: "#2f2929" },
    { name: "Pink", color: "#d98bb4" },
    { name: "Red", color: "#b85a45" },
    { name: "Blue", color: "#6688b8" }
];

const hairStyleNames = ["Straight", "Fro"];

const skinColors = [
    { name: "Porcelain", color: "#ffe0c9" },
    { name: "Warm", color: "#d99a75" },
    { name: "Golden", color: "#b97a57" },
    { name: "Deep", color: "#70412f" }
];

const roomNames = [
    "Flower Cafe",
    "Fairy Garden",
    "Bunny Bakery"
];

let furniture = [];
let customers = [];
let decorStorage = [];
let selectedDecor = null;
let storeDoor = null;
let storeSign = null;
let isEditMode = false;
let layoutDirty = false;
const stockDisplayItems = [];
const customerSeats = [];
const tablePaymentCounts = [];
const tableSets = [];
let tableIdCounter = 0;
const tableSetCosts = { 2: 25, 4: 35 };
const tableSetSpots = [
    { x: -2.5, z: 6.5 },
    { x: 2.5, z: 6.5 }
];

let customerTimer = 0;
// =====================================
// USER INTERFACE HELPERS
// =====================================

function showMessage(text) {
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
    if ((isEditMode || layoutDirty) && !isFurnitureLayoutValid()) {
        showMessage("Place every chair at a table and leave every table with a chair before saving.");
        return false;
    }

    const savedFurniture = furniture.map(item => ({
        type: item.userData.furnitureType || "flower",
        x: item.position.x,
        z: item.position.z,
        rotation: item.rotation.y,
        tableId: item.userData.tableId ?? null,
        slotIndex: item.userData.slotIndex ?? null,
        seatCapacity: item.userData.seatCapacity,
        flowerColor: item.userData.flowerColor,
        isDefault: item.userData.isDefault === true
    }));
    const savedPayments = outstandingPayments.map(payment => ({
        seatIndex: payment.userData.seatIndex,
        value: payment.userData.value,
        x: payment.position.x,
        z: payment.position.z,
        axis: payment.userData.axis
    }));

    const saveData = {
        ...game,
        inventory: { ...game.inventory },
        appliances: { ...game.appliances },
        furniture: savedFurniture,
        decorStorage: decorStorage.map(item => ({
            ...item,
            chairSlots: item.chairSlots ? [...item.chairSlots] : undefined
        })),
        payments: savedPayments
    };

    try {
        localStorage.setItem(
            "fairyBloomSave",
            JSON.stringify(saveData)
        );

        showMessage("Your magical cafe has been saved! 💗");
        layoutDirty = false;
        return true;
    } catch (error) {
        console.error("Save failed:", error);
        showMessage("Couldn't save your game!");
        return false;
    }
}

function loadGame() {
    try {
        const saved = localStorage.getItem("fairyBloomSave");

        if (!saved) return;

        const data = JSON.parse(saved);

        game.coins = Number.isFinite(data.coins)
            ? Math.max(0, Math.floor(data.coins))
            : 50;
        game.level = Number.isFinite(data.level)
            ? Math.max(1, Math.floor(data.level))
            : 1;
        game.room = Number.isFinite(data.room)
            ? THREE.MathUtils.clamp(Math.floor(data.room), 1, 3)
            : 1;
        game.outfit = Number.isInteger(data.outfit)
            ? ((data.outfit % outfits.length) + outfits.length) % outfits.length
            : 0;
        game.wings = Number.isInteger(data.wings)
            ? ((data.wings % 4) + 4) % 4
            : 0;
        game.hair = Number.isInteger(data.hair)
            ? ((data.hair % hairColors.length) + hairColors.length) % hairColors.length
            : 0;
        game.hairStyle = Number.isInteger(data.hairStyle)
            ? THREE.MathUtils.clamp(data.hairStyle, 0, hairStyleNames.length - 1)
            : 0;
        game.skin = Number.isInteger(data.skin)
            ? ((data.skin % skinColors.length) + skinColors.length) % skinColors.length
            : 0;
        game.storeOpen = data.storeOpen === true;
        if (data.appliances && typeof data.appliances === "object") {
            game.appliances.oven = data.appliances.oven === true;
            game.appliances.blender = data.appliances.blender === true;
        }

        if (data.inventory) {
            for (const key of Object.keys(game.inventory)) {
                const value = data.inventory[key];

                if (Number.isFinite(value)) {
                    game.inventory[key] = Math.max(0, Math.floor(value));
                }
            }
        }

        decorStorage = Array.isArray(data.decorStorage)
            ? data.decorStorage.flatMap(item => {
                if (
                    !item ||
                    !["flower", "oven", "blender", "tableSet", "chair"].includes(item.type) ||
                    !Number.isFinite(item.x) ||
                    !Number.isFinite(item.z)
                ) {
                    return [];
                }

                if (item.type === "tableSet") {
                    const seatCapacity = item.seatCapacity === 2 ? 2 : 4;
                    const chairSlots = Array.isArray(item.chairSlots)
                        ? [...new Set(item.chairSlots)].filter(
                            index =>
                                Number.isInteger(index) &&
                                index >= 0 &&
                                index < seatCapacity
                        )
                        : Array.from({ length: seatCapacity }, (_, index) => index);
                    if (!chairSlots.length) return [];
                    const storedItem = {
                        type: item.type,
                        x: item.x,
                        z: item.z,
                        rotation: Number.isFinite(item.rotation) ? item.rotation : 0,
                        seatCapacity,
                        chairSlots
                    };
                    storedItem.saleValue = getDecorSaleValue({
                        ...storedItem,
                        saleValue: item.saleValue
                    });
                    return [storedItem];
                }

                const storedItem = {
                    type: item.type,
                    x: item.x,
                    z: item.z,
                    rotation: Number.isFinite(item.rotation) ? item.rotation : 0,
                    tableId: typeof item.tableId === "string" ? item.tableId : null,
                    slotIndex: Number.isInteger(item.slotIndex) ? item.slotIndex : null,
                    seatCapacity: item.seatCapacity === 2 ? 2 : 4,
                    color: typeof item.color === "string" ? item.color : "#ff91c7",
                    isDefault: item.isDefault === true
                };
                storedItem.saleValue = getDecorSaleValue({
                    ...storedItem,
                    saleValue: item.saleValue
                });
                return [storedItem];
            })
            : [];

        if (Array.isArray(data.furniture)) {
            const hasSavedTableLayout = data.furniture.some(
                item =>
                    item?.type === "table" ||
                    item?.type === "chair" ||
                    item?.type === "tableSet"
            );
            for (const item of furniture) {
                scene.remove(item);
                item.traverse(object => {
                    if (object.isMesh) object.geometry.dispose();
                });
            }
            furniture.length = 0;
            tableSets.length = 0;
            customerSeats.length = 0;
            tablePaymentCounts.length = 0;

            data.furniture.forEach(item => {
                if (
                    !item ||
                    !Number.isFinite(item.x) ||
                    !Number.isFinite(item.z)
                ) {
                    return;
                }

                const type = [
                    "oven", "blender", "tableSet", "table", "chair"
                ].includes(item.type)
                    ? item.type
                    : "flower";
                let decoration;

                if (type === "table") {
                    decoration = createTable(
                        item.x,
                        item.z,
                        item.seatCapacity === 2 ? 2 : 4,
                        item.tableId
                    );
                } else if (type === "chair") {
                    decoration = createChair(
                        item.x,
                        item.z,
                        Number.isFinite(item.rotation) ? item.rotation : 0,
                        item.tableId,
                        Number.isInteger(item.slotIndex) ? item.slotIndex : null
                    );
                    decoration.userData.isDefault = item.isDefault === true;
                    decoration.userData.savedRotation = Number.isFinite(item.rotation)
                        ? item.rotation
                        : null;
                } else if (type === "tableSet") {
                    const table = createTableSet(
                        item.x,
                        item.z,
                        item.seatCapacity === 2 ? 2 : 4,
                        item.tableId,
                        item.chairSlots
                    );
                    table.rotation.y = Number.isFinite(item.rotation) ? item.rotation : 0;
                    placeTableChairs(table);
                    return;
                } else if (type === "flower") {
                    decoration = createFlower(
                        item.x,
                        item.z,
                        typeof item.flowerColor === "string"
                            ? item.flowerColor
                            : "#ff91c7"
                    );
                    decoration.userData.isDefault = item.isDefault === true;
                } else {
                    decoration = createAppliance(type, item.x, item.z);
                }

                if (Number.isFinite(item.rotation)) {
                    decoration.rotation.y = item.rotation;
                }
                if (type !== "tableSet") furniture.push(decoration);
                if (type === "oven" || type === "blender") {
                    game.appliances[type] = true;
                }
            });

            if (hasSavedTableLayout) {
                const tablesById = new Map(
                    tableSets.map(table => [table.userData.tableId, table])
                );
                for (const chair of furniture.filter(
                    item => item.userData.furnitureType === "chair"
                )) {
                    if (!chair.userData.seat) {
                        const table = tablesById.get(chair.userData.tableId);
                        const slotIndex = chair.userData.slotIndex;
                        if (
                            table &&
                            Number.isInteger(slotIndex) &&
                            isTableSeatSlotAvailable(table, slotIndex)
                        ) {
                            registerTableSeat(table, chair, slotIndex);
                            const slot = getTableSeatPosition(table, slotIndex);
                            chair.position.set(slot.x, 0, slot.z);
                            chair.rotation.y = chair.userData.savedRotation ?? slot.rotation;
                            updateTableSeat(chair.userData.seat);
                        } else {
                            registerTableSeat(null, chair);
                            pairChairWithNearestTable(chair, true);
                        }
                    }
                    delete chair.userData.savedRotation;
                }
                layoutDirty = !isFurnitureLayoutValid();
                if (layoutDirty) game.storeOpen = false;
            }
        }

        for (const type of ["oven", "blender"]) {
            const isPlaced = furniture.some(
                item => item.userData.furnitureType === type
            );
            if (
                decorStorage.some(item => item.type === type) &&
                !isPlaced
            ) {
                game.appliances[type] = false;
            }
            if (game.appliances[type] && !isPlaced) {
                const spot = applianceSpots[type];
                furniture.push(createAppliance(type, spot.x, spot.z));
            }
        }

        if (Array.isArray(data.payments)) {
            data.payments.forEach(restorePaymentCoins);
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
const strawberryRed = material("#d94d68");
const stainlessSteel = material("#cbd1d4", {
    metalness: 0.75,
    roughness: 0.28
});
const ovenGlass = material("#211a27", {
    roughness: 0.12,
    metalness: 0.05
});

// =====================================
// 🏡 3D CAFE FLOOR
// =====================================

function addBox(
    name, x, y, z,
    sx, sy, sz, mat,
    parent = scene
) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz),
        mat
    );

    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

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

function addTaperedCylinder(
    name, x, y, z,
    bottomRadius, topRadius, height, mat,
    parent = scene
) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(topRadius, bottomRadius, height, 32),
        mat
    );

    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function addTorus(
    name, x, y, z,
    radius, tube, mat,
    parent = scene
) {
    const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 12, 32),
        mat
    );

    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.rotation.x = Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function updateControlLabel(label, text) {
    const { canvas, context } = label.userData;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(255, 255, 255, 0.96)";
    context.strokeStyle = "#a45e91";
    context.lineWidth = 5;
    context.fillRect(4, 4, 504, 120);
    context.strokeRect(4, 4, 504, 120);
    context.fillStyle = "#784b70";
    context.font = "bold 58px Trebuchet MS, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, 256, 64, 480);
    label.material.map.needsUpdate = true;
}

function addControlLabel(parent, text, x, y, z, width, height = 0.22) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;

    const context = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthWrite: false
        })
    );
    label.position.set(x, y, z);
    label.scale.set(width, height, 1);
    label.userData.canvas = canvas;
    label.userData.context = context;
    parent.add(label);
    updateControlLabel(label, text);

    return label;
}

function addButtonLabel(button, text) {
    const { width, height, depth } = button.geometry.parameters;
    const labelWidth = width * 0.94;
    const labelHeight = height * 0.82;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = Math.round(canvas.width * labelHeight / labelWidth);

    const context = canvas.getContext("2d");
    let fontSize = Math.floor(canvas.height * 0.72);
    context.font = `900 ${fontSize}px Arial, sans-serif`;
    const textWidth = context.measureText(text).width;
    if (textWidth > canvas.width * 0.9) {
        fontSize = Math.floor(fontSize * canvas.width * 0.9 / textWidth);
        context.font = `900 ${fontSize}px Arial, sans-serif`;
    }
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = Math.max(3, fontSize * 0.06);
    context.strokeStyle = "rgba(255, 255, 255, 0.8)";
    context.strokeText(text, canvas.width / 2, canvas.height / 2);
    context.fillStyle = "#000000";
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthWrite: false
        })
    );
    label.position.z = depth / 2 + 0.012;
    label.scale.set(labelWidth, labelHeight, 1);
    button.add(label);

    return label;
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

addBox("Left wall rear section", -9, 3, -5.2, 0.4, 6, 8, purple);
addBox("Left wall front section", -9, 3, 5.2, 0.4, 6, 8, purple);
addBox("Left wall above door", -9, 4.35, 0, 0.4, 3.3, 2.4, purple);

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

}

createCounter();

const counterStockSlots = [
    [-0.38, -2.45], [0.48, -2.45], [1.34, -2.45],
    [-0.38, -2.95], [0.48, -2.95], [1.34, -2.95],
    [-0.38, -3.45], [0.48, -3.45], [1.34, -3.45]
];

function createCounterStockItem(inventoryKey, slotIndex) {
    const [x, z] = counterStockSlots[slotIndex];
    const item = new THREE.Group();
    addCylinder(0, 1.84, 0, 0.22, 0.045, white, item);

    if (inventoryKey === "cakes") {
        addCylinder(0, 1.97, 0, 0.15, 0.22, pink, item);
        addCylinder(0, 2.09, 0, 0.17, 0.045, palePink, item);
        addSphere(0, 2.16, 0, 0.055, 0.06, 0.055, strawberryRed, item);
    } else if (inventoryKey === "cupcakes") {
        addTaperedCylinder("Stock cupcake", 0, 1.96, 0, 0.09, 0.14, 0.18, pink, item);
        addSphere(0, 2.09, 0, 0.14, 0.11, 0.14, white, item);
        addSphere(0, 2.2, 0, 0.04, 0.04, 0.04, strawberryRed, item);
    } else if (inventoryKey === "cookies") {
        for (const cookieX of [-0.1, 0, 0.1]) {
            addCylinder(cookieX, 1.89, 0, 0.07, 0.035, gold, item);
        }
    } else if (inventoryKey === "milkshakes") {
        addTaperedCylinder("Stock milkshake glass", 0, 2.01, 0, 0.1, 0.14, 0.3, white, item);
        addCylinder(0, 2, 0, 0.105, 0.22, pink, item);
        addSphere(0, 2.19, 0, 0.12, 0.07, 0.12, palePink, item);
        addCylinder(0.08, 2.23, 0, 0.014, 0.22, green, item);
    } else if (inventoryKey === "lemonades") {
        addTaperedCylinder("Stock lemonade glass", 0, 2.01, 0, 0.1, 0.14, 0.3, white, item);
        addCylinder(0, 2, 0, 0.105, 0.22, gold, item);
        addCylinder(0.08, 2.23, 0, 0.014, 0.22, green, item);
    }

    item.position.set(x, 0, z);
    item.userData.inventoryKey = inventoryKey;
    item.traverse(object => {
        if (!object.isMesh) return;
        object.userData.interaction = "serve-stock";
        object.userData.inventoryKey = inventoryKey;
        interactiveMeshes.push(object);
    });
    scene.add(item);
    return item;
}

function syncCounterStockDisplay() {
    for (const item of stockDisplayItems) {
        const meshes = new Set();
        item.traverse(object => {
            if (!object.isMesh) return;
            meshes.add(object);
            object.geometry.dispose();
        });
        for (let index = interactiveMeshes.length - 1; index >= 0; index--) {
            if (meshes.has(interactiveMeshes[index])) {
                interactiveMeshes.splice(index, 1);
            }
        }
        scene.remove(item);
    }
    stockDisplayItems.length = 0;

    let slotIndex = 0;
    for (const inventoryKey of [
        "cakes",
        "cupcakes",
        "cookies",
        "milkshakes",
        "lemonades"
    ]) {
        const visibleCount = Math.min(
            game.inventory[inventoryKey],
            counterStockSlots.length - slotIndex
        );
        for (let count = 0; count < visibleCount; count++) {
            stockDisplayItems.push(createCounterStockItem(inventoryKey, slotIndex));
            slotIndex++;
        }
        if (slotIndex >= counterStockSlots.length) break;
    }
}

function createStoreDoor() {
    addBox("Store entrance path", -9.65, -0.25, 0, 1.5, 0.5, 2.4, palePink);
    addBox("Door frame left", -8.72, 1.32, -1.08, 0.2, 2.64, 0.16, wood);
    addBox("Door frame right", -8.72, 1.32, 1.08, 0.2, 2.64, 0.16, wood);
    addBox("Door frame top", -8.72, 2.64, 0, 0.2, 0.16, 2.32, wood);
    addBox("Store sign board", -8.68, 3.08, 0, 0.16, 0.62, 2.1, pink);

    storeDoor = new THREE.Group();
    storeDoor.position.set(-8.68, 0, -0.96);
    addBox("Cafe door", 0, 1.27, 0.96, 0.14, 2.5, 1.9, purple, storeDoor);
    addBox("Cafe door inset", 0.08, 1.38, 0.96, 0.035, 1.62, 1.42, pink, storeDoor);
    addSphere(0.13, 1.25, 1.66, 0.06, 0.07, 0.07, gold, storeDoor);
    scene.add(storeDoor);

    storeSign = addControlLabel(scene, "CLOSED", -8.55, 3.08, 0, 1.82, 0.42);
    storeSign.userData.interaction = "toggle-store";
    interactiveMeshes.push(storeSign);
}

createStoreDoor();

function updateStoreDoor() {
    if (storeSign) {
        updateControlLabel(
            storeSign,
            game.storeOpen ? "OPEN" : isEditMode ? "EDIT" : "CLOSED"
        );
    }
    const cafeButton = document.getElementById("cafe-button");
    if (cafeButton) {
        cafeButton.textContent = isEditMode
            ? "🎨 Edit Mode"
            : game.storeOpen
                ? "🔒 Close Cafe"
                : "🏡 Open Cafe";
        cafeButton.disabled =
            !game.storeOpen &&
            (isEditMode || layoutDirty || !isFurnitureLayoutValid());
    }
    const status = document.getElementById("store-prep-info");
    if (status) {
        status.textContent = isEditMode
            ? "Edit Mode is active. Save & Exit Edit before opening the cafe."
            : game.storeOpen
                ? "Cafe is open. Customers will arrive every few seconds."
                : "Cafe is closed. Prepare food for the counter before opening.";
    }
    updateEditModeButton();
    updateRecipeButtonLabels();
}

function toggleStore() {
    if (
        !game.storeOpen &&
        (isEditMode || layoutDirty || !isFurnitureLayoutValid())
    ) {
        showMessage(
            isEditMode
                ? "Save & Exit Edit Mode before opening the cafe."
                : "Enter Edit Mode and save a valid furniture layout before opening."
        );
        return;
    }

    game.storeOpen = !game.storeOpen;
    customerTimer = 0;
    updateStoreDoor();
    showMessage(
        game.storeOpen
            ? "The cafe is open! Customers can come in now. 🌸"
            : "The cafe is closed. No more customers will enter."
    );
}

function updateEditModeButton() {
    const button = document.getElementById("edit-mode-button");
    if (!button) return;

    button.textContent = isEditMode
        ? "💾 Save & Exit Edit"
        : "🎨 Edit Cafe";
    button.setAttribute("aria-pressed", String(isEditMode));
    button.disabled = !isEditMode && game.storeOpen;

    const closeButton = document.getElementById("close-panel");
    if (closeButton) closeButton.hidden = isEditMode;
}

function toggleEditMode() {
    if (isEditMode) {
        if (!saveGame()) return;

        isEditMode = false;
        updateStoreDoor();
        updateDecorationOptions();
        showMessage("Layout saved. Edit Mode is off; the cafe can open now!");
        return;
    }

    if (game.storeOpen || customers.length > 0 || outstandingPayments.length > 0) {
        showMessage("Close the cafe and clear customers and payments before editing.");
        return;
    }

    isEditMode = true;
    updateStoreDoor();
    updateDecorationOptions();
    showMessage("Edit Mode is on. Move or buy furniture, then Save & Exit Edit.");
}

function animateStoreDoor(deltaSeconds) {
    if (!storeDoor) return;
    const customersLeaving = customers.some(
        customer => customer.userData.state === "leaving"
    );
    const targetRotation = game.storeOpen || customersLeaving ? Math.PI / 2 : 0;
    storeDoor.rotation.y = THREE.MathUtils.damp(
        storeDoor.rotation.y,
        targetRotation,
        5,
        deltaSeconds
    );
}

function createCashRegister() {
    const register = new THREE.Group();

    addBox(
        "Cash register drawer",
        0, 1.87, 0,
        1.08, 0.14, 0.82,
        darkWood,
        register
    );
    addBox(
        "Cash drawer face",
        0, 1.87, -0.42,
        1, 0.11, 0.04,
        stainlessSteel,
        register
    );
    addBox(
        "Cash drawer handle",
        0, 1.87, -0.45,
        0.3, 0.025, 0.025,
        gold,
        register
    );
    addBox(
        "Cash register base",
        0, 2.01, 0,
        0.92, 0.16, 0.72,
        stainlessSteel,
        register
    );
    addBox(
        "Register screen stand",
        0, 2.17, -0.08,
        0.18, 0.2, 0.16,
        darkWood,
        register
    );
    addBox(
        "Register screen housing",
        0, 2.46, -0.18,
        0.68, 0.48, 0.14,
        stainlessSteel,
        register
    );
    addBox(
        "Register screen bezel",
        0, 2.46, -0.26,
        0.56, 0.34, 0.035,
        darkWood,
        register
    );
    addBox(
        "Cash register display",
        0, 2.46, -0.282,
        0.48, 0.25, 0.02,
        green,
        register
    );
    cashRegisterLabel = addControlLabel(
        register,
        "READY",
        0, 2.46, -0.3,
        0.44, 0.22
    );

    const ringButton = addBox(
        "Ring up order button",
        0, 2.12, 0.27,
        0.58, 0.12, 0.32,
        gold,
        register
    );
    ringButton.userData.interaction = "ring-order";
    interactiveMeshes.push(ringButton);
    addButtonLabel(ringButton, "RING ORDER");

    register.position.set(2.35, 0, -3.4);
    register.rotation.y = Math.PI;
    scene.add(register);

    return register;
}

createCashRegister();

// =====================================
// 🌷 TABLES
// =====================================

const tableSeatPositions = [
    { x: 0, z: 1.65, rotation: Math.PI },
    { x: 0, z: -1.65, rotation: 0 },
    { x: 1.65, z: 0, rotation: -Math.PI / 2 },
    { x: -1.65, z: 0, rotation: Math.PI / 2 }
];

function getTableSeatPosition(table, slotIndex) {
    const slot = tableSeatPositions[slotIndex];
    if (!slot || slotIndex >= table.userData.seatCapacity) return null;
    const cosine = Math.cos(table.rotation.y);
    const sine = Math.sin(table.rotation.y);

    return {
        x: table.position.x + slot.x * cosine + slot.z * sine,
        z: table.position.z - slot.x * sine + slot.z * cosine,
        rotation: slot.rotation + table.rotation.y
    };
}

function isTableSeatSlotAvailable(table, slotIndex, exceptSeat = null) {
    if (!getTableSeatPosition(table, slotIndex)) return false;
    return !customerSeats.some(
        seat =>
            seat !== exceptSeat &&
            seat.tableRef === table &&
            seat.slotIndex === slotIndex
    );
}

function createTable(x, z, seatCapacity = 4, tableId = null) {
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
    table.userData.furnitureType = "table";
    table.userData.tableId = typeof tableId === "string" && tableId
        ? tableId
        : `table-${++tableIdCounter}`;
    table.userData.seatCapacity = seatCapacity === 2 ? 2 : 4;
    const tableIdNumber = Number(String(table.userData.tableId).split("-").pop());
    if (Number.isFinite(tableIdNumber)) {
        tableIdCounter = Math.max(tableIdCounter, tableIdNumber);
    }
    scene.add(table);
    tableSets.push(table);

    return table;
}


// =====================================
// 🪑 CHAIRS
// =====================================

function createChair(
    x,
    z,
    rotation = 0,
    tableId = null,
    slotIndex = null
) {
    const chair = new THREE.Group();

    addBox(
        "Chair seat",
        0, 0.55, 0,
        0.9, 0.18, 0.9,
        pink, chair
    );

    addBox(
        "Chair back",
        0, 1.05, -0.38,
        0.9, 1, 0.15,
        purple, chair
    );

    for (const dx of [-0.32, 0.32]) {
        for (const dz of [-0.32, 0.32]) {
            addBox(
                "Chair leg",
                dx, 0.25, dz,
                0.12, 0.5, 0.12,
                wood, chair
            );
        }
    }

    chair.position.set(x, 0, z);
    chair.rotation.y = rotation;
    chair.userData.furnitureType = "chair";
    chair.userData.tableId = tableId;
    chair.userData.slotIndex = slotIndex;
    scene.add(chair);

    return chair;
}

function updateTableSeat(seat) {
    const chair = seat.chairRef;
    const table = seat.tableRef;
    seat.x = chair.position.x;
    seat.z = chair.position.z;
    seat.rotation = chair.rotation.y;
    seat.tableX = table?.position.x ?? chair.position.x;
    seat.tableZ = table?.position.z ?? chair.position.z;
    seat.counterX = seat.tableX < 0 ? -1.4 : 1.4;

    const offsetX = chair.position.x - seat.tableX;
    const offsetZ = chair.position.z - seat.tableZ;
    const length = Math.hypot(offsetX, offsetZ) || 1;
    const sideX = Math.sign(offsetX);
    const sideZ = Math.sign(offsetZ);
    seat.mealOffsetX = (sideX || -sideZ) * 0.28;
    seat.mealOffsetZ = (sideZ || sideX) * 0.28;
    seat.paymentOffsetX = -offsetX / length * 0.68;
    seat.paymentOffsetZ = -offsetZ / length * 0.68;
    seat.paymentAxis = Math.abs(offsetX) > Math.abs(offsetZ) ? "z" : "x";
}

function registerTableSeat(table, chair, slotIndex = null) {
    const seat = { tableRef: table, chairRef: chair, slotIndex };
    updateTableSeat(seat);
    customerSeats.push(seat);
    tablePaymentCounts.push(0);
    chair.userData.seat = seat;
    chair.userData.tableId = table?.userData.tableId || null;
    chair.userData.slotIndex = slotIndex;
}

function createTableSet(
    x,
    z,
    seatCapacity = 4,
    tableId = null,
    chairSlots = null
) {
    const chairCount = seatCapacity === 2 ? 2 : 4;
    const table = createTable(x, z, chairCount, tableId);
    furniture.push(table);
    const id = table.userData.tableId;
    const selectedSlots = Array.isArray(chairSlots)
        ? [...new Set(chairSlots)].filter(
            slotIndex =>
                Number.isInteger(slotIndex) &&
                slotIndex >= 0 &&
                slotIndex < chairCount
        )
        : tableSeatPositions.slice(0, chairCount).map((_, index) => index);

    for (const slotIndex of selectedSlots) {
        const seatPosition = getTableSeatPosition(table, slotIndex);
        const chair = createChair(
            seatPosition.x,
            seatPosition.z,
            seatPosition.rotation,
            id,
            slotIndex
        );
        furniture.push(chair);
        registerTableSeat(table, chair, slotIndex);
    }

    return table;
}

function pairChairWithNearestTable(chair, forceNearest = false) {
    const seat = chair.userData.seat;
    if (!seat) return false;

    const nearestSlot = tableSets
        .flatMap(table =>
            tableSeatPositions
                .slice(0, table.userData.seatCapacity)
                .map((_, slotIndex) => {
                    if (!isTableSeatSlotAvailable(table, slotIndex, seat)) {
                        return null;
                    }
                    const seatPosition = getTableSeatPosition(table, slotIndex);
                    return {
                        table,
                        slotIndex,
                        seatPosition,
                        distanceToTable: Math.hypot(
                            chair.position.x - table.position.x,
                            chair.position.z - table.position.z
                        ),
                        distanceToSlot: Math.hypot(
                            chair.position.x - seatPosition.x,
                            chair.position.z - seatPosition.z
                        )
                    };
                })
                .filter(Boolean)
        )
        .filter(candidate =>
            forceNearest || candidate.distanceToTable <= 2.5
        )
        .sort((a, b) => a.distanceToSlot - b.distanceToSlot)[0];

    if (!nearestSlot) return false;

    seat.tableRef = nearestSlot.table;
    seat.slotIndex = nearestSlot.slotIndex;
    chair.position.set(
        nearestSlot.seatPosition.x,
        0,
        nearestSlot.seatPosition.z
    );
    chair.rotation.y = nearestSlot.seatPosition.rotation;
    chair.userData.tableId = nearestSlot.table.userData.tableId;
    chair.userData.slotIndex = nearestSlot.slotIndex;
    updateTableSeat(seat);
    return true;
}

function isFurnitureLayoutValid() {
    const chairs = furniture.filter(
        item => item.userData.furnitureType === "chair"
    );

    for (const chair of chairs) {
        const seat = chair.userData.seat;
        if (
            !seat?.tableRef ||
            !Number.isInteger(seat.slotIndex) ||
            !isTableSeatSlotAvailable(seat.tableRef, seat.slotIndex, seat)
        ) {
            return false;
        }
    }

    return tableSets.every(table =>
        customerSeats.some(seat => seat.tableRef === table)
    );
}

function placeTableChairs(table) {
    for (const seat of customerSeats.filter(
        current => current.tableRef === table
    )) {
        const slot = getTableSeatPosition(table, seat.slotIndex);
        if (!slot) continue;

        seat.chairRef.position.set(slot.x, 0, slot.z);
        seat.chairRef.rotation.y = slot.rotation;
        updateTableSeat(seat);
    }
}

function getAvailableTableSpot() {
    return tableSetSpots.find(spot =>
        !tableSets.some(table =>
            Math.abs(table.position.x - spot.x) < 0.1 &&
            Math.abs(table.position.z - spot.z) < 0.1
        )
    );
}

// Cafe seating
createTableSet(-5, 2, 2);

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
    flower.userData.furnitureType = "flower";
    flower.userData.flowerColor = color;
    scene.add(flower);

    return flower;
}

const applianceSpots = {
    oven: { x: -4.2, z: -4.5 },
    blender: { x: 4.2, z: -4.5 }
};

const applianceCosts = {
    oven: 25,
    blender: 20
};

function createAppliance(type, x, z) {
    const appliance = new THREE.Group();

    if (type === "oven") {
        addBox("Oven body", 0, 0.85, 0, 1.9, 1.7, 1.1, stainlessSteel, appliance);
        addBox("Oven control panel", 0, 1.53, 0.58, 1.72, 0.34, 0.16, stainlessSteel, appliance);
        addBox("Oven door", 0, 0.72, 0.58, 1.42, 0.88, 0.14, ovenGlass, appliance);
        addBox(
            "Oven window", 0, 0.76, 0.65,
            0.88, 0.43, 0.04,
            material("#f59f52", {
                emissive: "#d87942",
                emissiveIntensity: 0.45,
                roughness: 0.18
            }),
            appliance
        );
        addBox("Oven handle", 0, 1.13, 0.74, 1.05, 0.09, 0.08, stainlessSteel, appliance);

        for (const knobX of [-0.66, -0.44, 0.44, 0.66]) {
            addCylinder(
                knobX, 1.53, 0.7,
                0.07, 0.07,
                material("#6a4b56", { metalness: 0.2, roughness: 0.35 }),
                appliance
            ).rotation.x = Math.PI / 2;
        }

        addBox("Oven foot left", -0.68, 0.08, 0.38, 0.16, 0.16, 0.16, darkWood, appliance);
        addBox("Oven foot right", 0.68, 0.08, 0.38, 0.16, 0.16, 0.16, darkWood, appliance);
    } else {
        addBox("Blender base", 0, 0.38, 0, 1.32, 0.76, 0.78, stainlessSteel, appliance);
        addCylinder(0, 0.79, 0, 0.38, 0.12, material("#4c3b52", { roughness: 0.32 }), appliance);
        addTaperedCylinder(
            "Blender glass",
            0, 1.16, 0,
            0.34, 0.48, 0.92,
            material("#dff7ff", {
                transparent: true,
                opacity: 0.48,
                roughness: 0.08,
                metalness: 0.05
            }),
            appliance
        );
        addTaperedCylinder(
            "Blender ingredients",
            0, 1.12, 0,
            0.29, 0.40, 0.62,
            material("#f7b2c8", { roughness: 0.45 }),
            appliance
        );
        addCylinder(0, 1.64, 0, 0.49, 0.12, purple, appliance);
        addTorus("Blender rim", 0, 1.64, 0, 0.43, 0.025, stainlessSteel, appliance);

        addTorus("Blender handle", 0.48, 1.25, 0, 0.32, 0.055, stainlessSteel, appliance).rotation.y = Math.PI / 2;
        addCylinder(0, 0.38, 0.42, 0.11, 0.05, material("#e2b2ce", { roughness: 0.35 }), appliance).rotation.x = Math.PI / 2;
    }

    appliance.position.set(x, 0, z);
    appliance.userData.furnitureType = type;
    scene.add(appliance);

    return appliance;
}

// Starting flowers
for (const [x, z] of [
    [-7, -5],
    [7, -5],
    [-7, 6],
    [7, 6]
]) {
    const flower = createFlower(x, z);
    flower.userData.isDefault = true;
    furniture.push(flower);
}

// =====================================
// 🧚 FAIRY CHARACTER
// =====================================

const characterScale = 1.12;
const fairy = new THREE.Group();
fairy.scale.setScalar(characterScale);

scene.add(fairy);


// =====================================
// 🦵 ANIMATED FAIRY LEGS
// =====================================

const fairyLegs = [];
const hairMaterial = material("#8e604e");
const skinMaterial = material("#ffe0c9");

for (const side of [-1, 1]) {
    const leg = new THREE.Group();

    const legMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.6, 16),
        skinMaterial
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
    skinMaterial,
    fairy
);

// Head
addSphere(
    0, 2.55, 0,
    0.48, 0.48, 0.43,
    skinMaterial,
    fairy
);

const hairStyleGroups = [];

const straightHair = new THREE.Group();
addSphere(0, 2.8, -0.1, 0.5, 0.38, 0.45, hairMaterial, straightHair);
addSphere(0, 2.9, 0.25, 0.38, 0.2, 0.2, hairMaterial, straightHair);
addSphere(0, 2.35, -0.2, 0.38, 0.62, 0.25, hairMaterial, straightHair);
for (const side of [-1, 1]) {
    addSphere(side * 0.37, 2.38, -0.08, 0.2, 0.55, 0.27, hairMaterial, straightHair);
}
fairy.add(straightHair);
hairStyleGroups.push(straightHair);

const froHair = new THREE.Group();
const froCenterY = 2.85;
const froCenterZ = -0.08;
const froRadiusX = 0.62;
const froRadiusY = 0.52;
const froRadiusZ = 0.57;

addSphere(
    0, froCenterY, froCenterZ,
    froRadiusX, froRadiusY, froRadiusZ,
    hairMaterial,
    froHair
);

for (const [ringIndex, ring] of [
    { angle: 0.32, curls: 8 },
    { angle: 0.67, curls: 15 },
    { angle: 1.02, curls: 20 },
    { angle: 1.36, curls: 22 },
    { angle: 1.68, curls: 22 },
    { angle: 1.98, curls: 22 }
].entries()) {
    for (let index = 0; index < ring.curls; index++) {
        const around = (index / ring.curls) * Math.PI * 2 + (ringIndex % 2) * 0.08;
        if (ringIndex >= 4 && Math.sin(around) > 0.3) continue;

        const curlSize = ringIndex === 0 ? 0.135 : 0.145;
        addSphere(
            Math.sin(ring.angle) * Math.cos(around) * (froRadiusX + 0.015),
            froCenterY + Math.cos(ring.angle) * (froRadiusY + 0.015),
            froCenterZ + Math.sin(ring.angle) * Math.sin(around) * (froRadiusZ + 0.015),
            curlSize, curlSize, curlSize,
            hairMaterial,
            froHair
        );
    }
}
fairy.add(froHair);
hairStyleGroups.push(froHair);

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

const fairyArms = [];

for (const side of [-1, 1]) {
    const arm = new THREE.Group();

    const armMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.075, 0.75, 16),
        skinMaterial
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
let fairyTask = null;
const orderQueue = [];

window.addEventListener("keydown", (event) => {
    keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
});


let walkTime = 0;

function moveFairy(deltaSeconds) {
    if (fairyTask?.phase === "using") {
        fairyTask.timeRemaining -= deltaSeconds;

        if (fairyTask.timeRemaining <= 0) {
            const task = fairyTask;
            fairyTask = null;
            finishBaking(task.recipe, task.customer, task.prep);
        }

        return false;
    }

    if (fairyTask?.phase === "handoff") {
        fairyTask.timeRemaining -= deltaSeconds;

        if (fairyTask.timeRemaining <= 0) {
            const task = fairyTask;
            fairyTask = null;
            finishCustomerDelivery(task.customer);
        }

        return false;
    }

    if (fairyTask) {
        const { targetX, targetZ } = fairyTask;
        const dx = targetX - fairy.position.x;
        const dz = targetZ - fairy.position.z;
        const distance = Math.hypot(dx, dz);

        if (distance <= moveSpeed) {
            fairy.position.x = targetX;
            fairy.position.z = targetZ;
            fairy.rotation.y = Math.atan2(dx, dz);
            if (fairyTask.type === "delivery") {
                const customer = fairyTask.customer;
                fairy.rotation.y = Math.atan2(
                    customer.position.x - fairy.position.x,
                    customer.position.z - fairy.position.z
                );
                fairyTask.phase = "handoff";
                fairyTask.timeRemaining = 1.1;
                showMessage("Handing the order to your customer...");
            } else if (fairyTask.type === "collect-payment") {
                const payment = fairyTask.payment;
                fairyTask = null;
                finishPaymentCollection(payment);
            } else {
                fairyTask.phase = "using";
                fairyTask.timeRemaining = 1.5;
                showMessage(`Using the ${fairyTask.appliance} to prepare the order...`);
            }
            return false;
        }

        fairy.position.x += (dx / distance) * moveSpeed;
        fairy.position.z += (dz / distance) * moveSpeed;
        fairy.rotation.y = Math.atan2(dx, dz);
        return true;
    }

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
    game.outfit =
        ((Math.floor(index) % outfits.length) + outfits.length) %
        outfits.length;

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

function changeHair(index) {
    game.hair =
        ((Math.floor(index) % hairColors.length) + hairColors.length) %
        hairColors.length;

    hairMaterial.color.set(hairColors[game.hair].color);
    updateAppearanceSelection();
    showMessage(`Your fairy's hair is now ${hairColors[game.hair].name.toLowerCase()}! ✨`);
}

function changeHairStyle(index) {
    game.hairStyle =
        ((Math.floor(index) % hairStyleNames.length) + hairStyleNames.length) %
        hairStyleNames.length;

    hairStyleGroups.forEach((group, groupIndex) => {
        group.visible = groupIndex === game.hairStyle;
    });
    updateAppearanceSelection();
    showMessage(`Your fairy's hairstyle is now ${hairStyleNames[game.hairStyle].toLowerCase()}! ✨`);
}

function changeSkin(index) {
    game.skin =
        ((Math.floor(index) % skinColors.length) + skinColors.length) %
        skinColors.length;

    skinMaterial.color.set(skinColors[game.skin].color);
    updateAppearanceSelection();
    showMessage(`Your fairy's skin tone is now ${skinColors[game.skin].name.toLowerCase()}! ✨`);
}

function updateAppearanceSelection() {
    document.querySelectorAll("[data-hair-style-index]").forEach(button => {
        button.classList.toggle(
            "selected",
            Number(button.dataset.hairStyleIndex) === game.hairStyle
        );
    });
    document.querySelectorAll("[data-hair-index]").forEach(button => {
        button.classList.toggle(
            "selected",
            Number(button.dataset.hairIndex) === game.hair
        );
    });
    document.querySelectorAll("[data-skin-index]").forEach(button => {
        button.classList.toggle(
            "selected",
            Number(button.dataset.skinIndex) === game.skin
        );
    });
}

// =====================================
// ✨ FAIRY ANIMATIONS
// =====================================

const fairyStartY = fairy.position.y;

function animateFairy(time, moving) {
    if (moving) {
        walkTime += 0.14;

        const swing = Math.sin(walkTime) * 0.55;

        // Natural forward and backward leg movement
        fairyLegs[0].rotation.x = swing;
        fairyLegs[1].rotation.x = -swing;

        // Gentle walking bounce
        fairy.position.y =
            fairyStartY + Math.abs(Math.sin(walkTime * 2)) * 0.05;

    } else {
        // Relaxed standing pose
        fairyLegs.forEach(leg => {
            leg.rotation.x = THREE.MathUtils.damp(
                leg.rotation.x, 0, 10, 1 / 60
            );
        });

        // Gentle magical floating
        fairy.position.y =
            fairyStartY + Math.sin(time * 0.002) * 0.08;
    }

    // Animated wings
    const flap = Math.sin(time * 0.008) * 0.18;

    wings.forEach((wing, index) => {
        wing.rotation.z =
            (index === 0 ? -1 : 1) * flap;
    });
    
    // Animated fairy arms
    if (fairyTask?.phase === "handoff") {
        fairyArms.forEach(arm => {
            arm.rotation.x = -0.8;
        });
    } else if (moving) {
        const armSwing = Math.sin(walkTime) * 0.45;

        fairyArms[0].rotation.x = -armSwing;
        fairyArms[1].rotation.x = armSwing;
    } else {
        fairyArms.forEach(arm => {
            arm.rotation.x = THREE.MathUtils.damp(
                arm.rotation.x,
                0,
                8,
                1 / 60
            );
        });
    }

}

// =====================================
// 🐰 CUSTOMER CHARACTERS
// =====================================

function createCustomer(type = "bunny") {
    const customer = new THREE.Group();
    customer.scale.setScalar(characterScale);
    const isKitten = type === "kitten";
    const detailMaterials = [];
    let pawPadMaterial = null;

    const fur = material(
        isKitten ? "#b9aaa0" : "#fff5ed"
    );
    if (isKitten) detailMaterials.push(fur);

    // Body
    const body = addSphere(
        0, isKitten ? 0.85 : 0.9, 0,
        isKitten ? 0.4 : 0.45,
        isKitten ? 0.49 : 0.62,
        isKitten ? 0.35 : 0.4,
        fur,
        customer
    );

    // Head
    const head = addSphere(
        0, isKitten ? 1.65 : 1.74, 0,
        isKitten ? 0.45 : 0.5,
        isKitten ? 0.43 : 0.47,
        isKitten ? 0.4 : 0.44,
        fur,
        customer
    );

    // Ears
    if (type === "bunny") {
        const innerEarMaterial = material("#efb7c1", { roughness: 0.88 });
        detailMaterials.push(innerEarMaterial);
        for (const side of [-1, 1]) {
            addSphere(
                side * 0.23, 2.26, 0,
                0.15, 0.54, 0.14,
                fur,
                customer
            );
            addSphere(
                side * 0.23, 2.27, 0.12,
                0.075, 0.38, 0.025,
                innerEarMaterial,
                customer
            );
            addSphere(
                side * 0.29, 0.98, 0.29,
                0.14, 0.29, 0.14,
                fur,
                customer
            );
        }

    } else {
        const leftEar = new THREE.Mesh(
            new THREE.ConeGeometry(0.2, 0.52, 3),
            fur
        );

        leftEar.position.set(-0.32, 2.05, 0.02);
        leftEar.rotation.z = 0.08;
        customer.add(leftEar);

        const rightEar = leftEar.clone();
        rightEar.position.x = 0.32;
        rightEar.rotation.z = -0.08;

        customer.add(rightEar);

        const innerEarMaterial = material("#dc9da5", { roughness: 0.85 });
        detailMaterials.push(innerEarMaterial);
        for (const side of [-1, 1]) {
            const innerEar = new THREE.Mesh(
                new THREE.ConeGeometry(0.105, 0.32, 3),
                innerEarMaterial
            );
            innerEar.position.set(side * 0.32, 2.07, 0.13);
            innerEar.rotation.z = side * -0.08;
            customer.add(innerEar);
        }
    }

    // Eyes
    if (isKitten) {
        const eyeWhite = material("#fffaf4", { roughness: 0.35 });
        detailMaterials.push(eyeWhite);
        for (const side of [-1, 1]) {
            addSphere(
                side * 0.17, 1.68, 0.385,
                0.075, 0.09, 0.04,
                eyeWhite,
                customer
            );
            addSphere(
                side * 0.17, 1.68, 0.42,
                0.045, 0.063, 0.03,
                darkWood,
                customer
            );
            addSphere(
                side * 0.155, 1.71, 0.447,
                0.014, 0.019, 0.012,
                white,
                customer
            );
        }
    } else {
        for (const side of [-1, 1]) {
            addSphere(
                side * 0.18, 1.77, 0.41,
                0.055, 0.075, 0.035,
                darkWood,
                customer
            );
            addSphere(
                side * 0.16, 1.8, 0.443,
                0.016, 0.022, 0.012,
                white,
                customer
            );
        }
    }

    // Nose
    const noseMaterial = material(isKitten ? "#d88791" : "#ed91ad");
    if (isKitten) {
        const muzzleMaterial = material("#eee4da", { roughness: 0.9 });
        const markingMaterial = material("#786c66", { roughness: 0.9 });
        const whiskerMaterial = material("#6d625d", { roughness: 0.8 });
        detailMaterials.push(muzzleMaterial, markingMaterial, whiskerMaterial);

        for (const side of [-1, 1]) {
            addSphere(
                side * 0.105, 1.52, 0.405,
                0.14, 0.105, 0.085,
                muzzleMaterial,
                customer
            );
        }

        for (const side of [-1, 0, 1]) {
            const stripe = addSphere(
                side * 0.105, side === 0 ? 1.99 : 1.96, 0.31,
                0.026, side === 0 ? 0.105 : 0.085, 0.018,
                markingMaterial,
                customer
            );
            stripe.rotation.z = side * -0.22;
        }

        const addKittenTube = (points, radius, tubeMaterial) => {
            const curve = new THREE.CatmullRomCurve3(
                points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
            );
            const whisker = new THREE.Mesh(
                new THREE.TubeGeometry(curve, 12, radius, 5, false),
                tubeMaterial
            );
            whisker.castShadow = true;
            customer.add(whisker);
        };

        for (const side of [-1, 1]) {
            for (const height of [-0.035, 0, 0.035]) {
                addKittenTube([
                    [side * 0.19, 1.52 + height, 0.45],
                    [side * 0.34, 1.53 + height * 1.5, 0.47],
                    [side * 0.48, 1.55 + height * 2, 0.45]
                ], 0.008, whiskerMaterial);
            }
        }
        for (const side of [-1, 1]) {
            addKittenTube([
                [0, 1.5, 0.535],
                [0, 1.46, 0.54],
                [side * 0.045, 1.46, 0.535]
            ], 0.01, whiskerMaterial);
        }

        const tail = new THREE.Mesh(
            new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3([
                    new THREE.Vector3(0.29, 0.72, -0.2),
                    new THREE.Vector3(0.48, 0.76, -0.34),
                    new THREE.Vector3(0.58, 0.98, -0.39),
                    new THREE.Vector3(0.53, 1.2, -0.4),
                    new THREE.Vector3(0.37, 1.31, -0.38)
                ]),
                32,
                0.075,
                8,
                false
            ),
            fur
        );
        tail.castShadow = true;
        tail.receiveShadow = true;
        customer.add(tail);

        const tailTip = addSphere(
            0.37, 1.31, -0.38,
            0.075, 0.075, 0.075,
            markingMaterial,
            customer
        );
        tailTip.castShadow = true;
    } else {
        const muzzleMaterial = material("#fffaf3", { roughness: 0.9 });
        pawPadMaterial = material("#e8aab8", { roughness: 0.75 });
        detailMaterials.push(muzzleMaterial, pawPadMaterial);

        for (const side of [-1, 1]) {
            addSphere(
                side * 0.09, 1.61, 0.43,
                0.12, 0.085, 0.075,
                muzzleMaterial,
                customer
            );
            addBox(
                "Bunny tooth",
                side * 0.03, 1.49, 0.51,
                0.05, 0.075, 0.035,
                white,
                customer
            );
        }

        addSphere(0, 0.78, -0.37, 0.16, 0.16, 0.16, white, customer);
    }

    addSphere(
        0, isKitten ? 1.53 : 1.62, isKitten ? 0.49 : 0.49,
        isKitten ? 0.07 : 0.055,
        isKitten ? 0.05 : 0.045,
        0.04,
        noseMaterial,
        customer
    );

    // Feet
    const pawMaterial = isKitten
        ? material("#e7d8cd", { roughness: 0.9 })
        : white;
    if (isKitten) detailMaterials.push(pawMaterial);
    for (const side of [-1, 1]) {
        addSphere(
            side * 0.2, 0.2, 0.1,
            0.17, 0.13, 0.2,
            pawMaterial,
            customer
        );
        if (isKitten) {
            for (let toe = -1; toe <= 1; toe++) {
                addSphere(
                    side * 0.2 + toe * 0.07, 0.22, 0.27,
                    0.035, 0.035, 0.025,
                    pawMaterial,
                    customer
                );
            }
        } else {
            addSphere(
                side * 0.2, 0.16, 0.275,
                0.07, 0.035, 0.02,
                pawPadMaterial,
                customer
            );
        }
    }

    customer.userData.type = type;
    customer.userData.ownedMaterials = [fur, noseMaterial, ...detailMaterials];
    customer.userData.body = body;
    customer.userData.head = head;
    customer.userData.baseHeadY = head.position.y;
    customer.userData.baseBodyScaleY = body.scale.y;
    customer.userData.state = "arriving";
    customer.userData.stateTime = 0;
    customer.userData.walkPhase = Math.random() * Math.PI * 2;

    customer.traverse(object => {
        if (!object.isMesh) return;
        object.userData.interaction = "serve-customer";
        object.userData.customer = customer;
        interactiveMeshes.push(object);
    });

    scene.add(customer);

    return customer;
}

// =====================================
// 🐰 CUSTOMER SPAWNING
// =====================================

const customerMenu = [
    { inventoryKey: "cakes", name: "Strawberry Cake", price: 25 },
    { inventoryKey: "cupcakes", name: "Pink Cupcake", price: 12 },
    { inventoryKey: "milkshakes", name: "Strawberry Milkshake", price: 18 },
    { inventoryKey: "cookies", name: "Honey Cookies", price: 16 },
    { inventoryKey: "lemonades", name: "Sparkle Lemonade", price: 14 }
];

function setCustomerDestination(customer, state, x, z) {
    customer.userData.state = state;
    customer.userData.stateTime = 0;
    customer.userData.targetPosition = new THREE.Vector2(x, z);
}

function drawCustomerBubble(bubble, text) {
    const { canvas, context } = bubble.userData;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(255, 255, 255, 0.97)";
    context.strokeStyle = "#e8b8dc";
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(48, 16);
    context.lineTo(464, 16);
    context.quadraticCurveTo(496, 16, 496, 48);
    context.lineTo(496, 112);
    context.quadraticCurveTo(496, 144, 464, 144);
    context.lineTo(48, 144);
    context.quadraticCurveTo(16, 144, 16, 112);
    context.lineTo(16, 48);
    context.quadraticCurveTo(16, 16, 48, 16);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = "#784b70";
    context.font = "bold 34px Trebuchet MS, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, 256, 80, 440);

    bubble.material.map.needsUpdate = true;
}

function showCustomerBubble(customer, text) {
    let bubble = customer.userData.bubble;

    if (!bubble) {
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 160;

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;

        bubble = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: texture,
                transparent: true,
                depthWrite: false
            })
        );
        bubble.position.set(0, 3.05, 0);
        bubble.scale.set(2.7, 0.85, 1);
        bubble.renderOrder = 10;
        bubble.userData.canvas = canvas;
        bubble.userData.context = canvas.getContext("2d");
        customer.add(bubble);
        customer.userData.bubble = bubble;
    }

    drawCustomerBubble(bubble, text);
}

function createCustomerMeal(customer) {
    const meal = new THREE.Group();
    const seat = customerSeats[customer.userData.seatIndex];
    const order = customer.userData.order;

    addCylinder(0, 1.23, 0, 0.42, 0.045, white, meal);
    addTorus("Plate rim", 0, 1.26, 0, 0.38, 0.025, palePink, meal);

    if (order.inventoryKey === "cakes") {
        addTaperedCylinder("Cake sponge", 0, 1.43, 0, 0.25, 0.28, 0.34, material("#f1c4a0", { roughness: 0.62 }), meal);
        addCylinder(0, 1.62, 0, 0.29, 0.08, material("#fff2f7", { roughness: 0.48 }), meal);
        addTorus("Cake filling", 0, 1.50, 0, 0.26, 0.018, material("#d95d87", { roughness: 0.55 }), meal);
        for (const berry of [
            [-0.17, 1.74, 0.02],
            [0.05, 1.79, -0.07],
            [0.17, 1.72, 0.08]
        ]) {
            addSphere(berry[0], berry[1], berry[2], 0.075, 0.09, 0.075, material("#d94d68", { roughness: 0.5 }), meal);
            addSphere(berry[0], berry[1] + 0.09, berry[2], 0.055, 0.018, 0.055, green, meal);
        }
    } else if (order.inventoryKey === "cupcakes") {
        addTaperedCylinder("Cupcake wrapper", 0, 1.38, 0, 0.14, 0.21, 0.26, material("#df82aa", { roughness: 0.7 }), meal);
        addTorus("Cupcake wrapper rim", 0, 1.51, 0, 0.19, 0.018, palePink, meal);
        addSphere(0, 1.63, 0, 0.21, 0.16, 0.21, material("#fff1f7", { roughness: 0.42 }), meal);
        addSphere(0, 1.78, 0, 0.12, 0.12, 0.12, palePink, meal);
        addSphere(0.02, 1.91, 0, 0.055, 0.055, 0.055, material("#b92f55", { roughness: 0.4 }), meal);
    } else if (order.inventoryKey === "cookies") {
        for (const [cookieIndex, x] of [-0.22, 0, 0.22].entries()) {
            const cookie = addCylinder(x, 1.31, cookieIndex === 1 ? -0.04 : 0.04, 0.13, 0.055, material("#c99052", { roughness: 0.82 }), meal);
            cookie.rotation.y = cookieIndex * 0.22;
            for (const chip of [[-0.04, 0.034], [0.035, -0.01], [0.01, 0.045]]) {
                addSphere(
                    x + chip[0],
                    1.345,
                    (cookieIndex === 1 ? -0.04 : 0.04) + chip[1],
                    0.022, 0.012, 0.022,
                    material("#5d3b32", { roughness: 0.65 }),
                    meal
                );
            }
        }
    } else if (order.inventoryKey === "lemonades") {
        addTaperedCylinder("Lemonade glass", 0, 1.49, 0, 0.13, 0.18, 0.48, material("#fff6b2", {
            transparent: true,
            opacity: 0.72,
            roughness: 0.1
        }), meal);
        addTorus("Lemonade rim", 0, 1.74, 0, 0.17, 0.018, white, meal);
        for (const iceX of [-0.055, 0.055]) {
            addBox("Ice cube", iceX, 1.58, 0.02, 0.08, 0.08, 0.08, material("#effcff", {
                transparent: true,
                opacity: 0.82,
                roughness: 0.05
            }), meal);
        }
        addCylinder(0.15, 1.82, 0, 0.035, 0.55, green, meal);
        addTorus("Lemon slice", -0.13, 1.67, 0.06, 0.09, 0.018, material("#fff176", { roughness: 0.5 }), meal);
    } else {
        addTaperedCylinder("Milkshake glass", 0, 1.49, 0, 0.13, 0.18, 0.48, material("#fff5fa", {
            transparent: true,
            opacity: 0.62,
            roughness: 0.08
        }), meal);
        addTaperedCylinder("Milkshake drink", 0, 1.45, 0, 0.12, 0.16, 0.38, material("#f39bb8", {
            roughness: 0.38,
            clearcoat: 0.15
        }), meal);
        addTorus("Milkshake rim", 0, 1.74, 0, 0.17, 0.018, white, meal);
        addSphere(0, 1.81, 0, 0.17, 0.13, 0.17, material("#fffafc", { roughness: 0.5 }), meal);
        addCylinder(0.13, 1.92, 0, 0.018, 0.55, material("#d47ab0", { roughness: 0.4 }), meal).rotation.z = -0.12;
        addSphere(0.05, 1.94, 0.02, 0.045, 0.045, 0.045, material("#bd3158", { roughness: 0.35 }), meal);
    }

    meal.scale.setScalar(0.58);
    meal.position.set(
        seat.tableX + seat.mealOffsetX,
        0.5,
        seat.tableZ + seat.mealOffsetZ
    );
    scene.add(meal);
    customer.userData.meal = meal;
}

function finishCustomerDelivery(customer) {
    if (customer.userData.state !== "beingServed") {
        processOrderQueue();
        return;
    }

    customer.userData.deliveryCompleted = true;
    customer.userData.deliveredOrderCorrect =
        customer.userData.deliveredOrderKey === customer.userData.order.inventoryKey;
    customer.userData.state = "eating";
    customer.userData.stateTime = 0;
    showCustomerBubble(customer, "Yum! So delicious!");
    createCustomerMeal(customer);
    showMessage(
        `You served the ${customer.userData.order.name}! ${customer.userData.type} is eating.`
    );
    processOrderQueue();
}

function getCustomerOpinion(customer) {
    const data = customer.userData;

    if (!data.deliveredOrderCorrect) {
        return {
            bubble: "Wrong order! 1/5",
            message: "The order was incorrect."
        };
    }

    if (data.serviceWaitSeconds <= 15) {
        return {
            bubble: "Quick & correct! 5/5",
            message: "Loved the quick, correct service!"
        };
    }

    if (data.serviceWaitSeconds <= 35) {
        return {
            bubble: "Correct order! 4/5",
            message: "Enjoyed the order and service."
        };
    }

    if (data.serviceWaitSeconds <= 60) {
        return {
            bubble: "Good treat, slow wait. 3/5",
            message: "Liked the treat, but waited a while."
        };
    }

    return {
        bubble: "Too slow! 2/5",
        message: "The wait was too long."
    };
}

function createPaymentPile(seatIndex, value, x, z, axis = "x") {
    const coins = new THREE.Group();
    const coinCount = Math.ceil(value / 10);

    for (let index = 0; index < coinCount; index++) {
        const coin = addCylinder(
            index * 0.2,
            1.28 + Math.floor(index / 2) * 0.055,
            0,
            0.13,
            0.055,
            gold,
            coins
        );
        coin.userData.interaction = "collect-payment";
        coin.userData.paymentPile = coins;
        interactiveMeshes.push(coin);
    }

    coins.position.set(x, 0, z);
    coins.rotation.y = axis === "z" ? Math.PI / 2 : 0;
    coins.userData.seatIndex = seatIndex;
    coins.userData.value = value;
    coins.userData.axis = axis;
    scene.add(coins);
    outstandingPayments.push(coins);
    return coins;
}

function createPaymentCoins(customer) {
    const seatIndex = customer.userData.seatIndex;
    const seat = customerSeats[seatIndex];
    const stackIndex = tablePaymentCounts[seatIndex]++;
    const stackOffset = ((stackIndex % 4) - 1.5) * 0.11;
    const stackLayerOffset = Math.floor(stackIndex / 4) * 0.2;

    return createPaymentPile(
        seatIndex,
        customer.userData.order.price,
        seat.tableX + seat.paymentOffsetX +
            (seat.paymentAxis === "x" ? stackOffset : stackLayerOffset),
        seat.tableZ + seat.paymentOffsetZ +
            (seat.paymentAxis === "z" ? stackOffset : stackLayerOffset),
        seat.paymentAxis
    );
}

function restorePaymentCoins(payment) {
    if (
        !payment ||
        !Number.isInteger(payment.seatIndex) ||
        payment.seatIndex < 0 ||
        payment.seatIndex >= customerSeats.length ||
        !Number.isInteger(payment.value) ||
        payment.value <= 0 ||
        !Number.isFinite(payment.x) ||
        !Number.isFinite(payment.z)
    ) {
        return;
    }

    tablePaymentCounts[payment.seatIndex]++;
    createPaymentPile(
        payment.seatIndex,
        payment.value,
        payment.x,
        payment.z,
        payment.axis === "z" ? "z" : "x"
    );
}

function collectPayment(payment) {
    if (fairyTask) {
        showMessage("The fairy is busy right now!");
        return;
    }

    if (!outstandingPayments.includes(payment)) return;

    fairyTask = {
        type: "collect-payment",
        payment,
        targetX: payment.position.x,
        targetZ: payment.position.z + 1.2
    };
    showMessage(`Walking to collect ${payment.userData.value} coins...`);
}

function finishPaymentCollection(payment) {
    const paymentIndex = outstandingPayments.indexOf(payment);
    if (paymentIndex === -1) {
        processOrderQueue();
        return;
    }

    game.coins += payment.userData.value;
    updateCoins();
    outstandingPayments.splice(paymentIndex, 1);

    const paymentMeshes = new Set();
    payment.traverse(object => {
        if (object.isMesh) {
            paymentMeshes.add(object);
            object.geometry.dispose();
        }
    });

    for (let index = interactiveMeshes.length - 1; index >= 0; index--) {
        if (paymentMeshes.has(interactiveMeshes[index])) {
            interactiveMeshes.splice(index, 1);
        }
    }

    scene.remove(payment);
    showMessage(`Collected ${payment.userData.value} coins! 💗`);
    processOrderQueue();
}

function spawnCustomer() {
    if (!game.storeOpen) return;

    const occupiedSeats = new Set(
        customers
            .filter(customer => customer.userData.state !== "leaving")
            .map(customer => customer.userData.seatIndex)
    );
    const seatIndex = customerSeats.findIndex(
        (seat, index) => seat.tableRef && !occupiedSeats.has(index)
    );

    if (seatIndex === -1) return;

    const type = Math.random() > 0.5
        ? "bunny"
        : "kitten";

    const customer = createCustomer(type);
    const seat = customerSeats[seatIndex];

    customer.userData.seatIndex = seatIndex;
    customer.userData.order =
        customerMenu[Math.floor(Math.random() * customerMenu.length)];
    customer.position.set(-10, 0, 0);
    customer.userData.targetPosition = new THREE.Vector2(
        seat.counterX,
        -1.8
    );

    customers.push(customer);

    showMessage(
        `A cute ${type} has arrived at the cafe!`
    );
}

function ringUpOrder() {
    const customer = customers.find(
        current => current.userData.state === "ordering"
    );

    if (!customer) {
        showMessage("No customer is waiting to order at the register!");
        return;
    }

    const seat = customerSeats[customer.userData.seatIndex];
    customer.userData.ordered = true;
    customer.userData.serviceWaitSeconds = 0;
    customer.userData.deliveryCompleted = false;
    setCustomerDestination(customer, "toSeat", seat.x, seat.z);
    updateRegisterDisplay();

    showMessage(
        `${customer.userData.type}'s ${customer.userData.order.name} order is registered!`
    );
}

function updateRegisterDisplay() {
    if (!cashRegisterLabel) return;

    const hasWaitingOrder = customers.some(
        customer => customer.userData.state === "ordering"
    );
    updateControlLabel(cashRegisterLabel, hasWaitingOrder ? "ORDER" : "READY");
}

// =====================================
// 🐾 CUSTOMER ANIMATIONS
// =====================================

function removeCustomerMeal(customer) {
    const meal = customer.userData.meal;
    if (!meal) return;

    scene.remove(meal);
    meal.traverse(object => {
        if (object.isMesh) object.geometry.dispose();
    });
    delete customer.userData.meal;
}

function removeCustomer(customer) {
    const ownedMaterials = new Set(customer.userData.ownedMaterials);
    const geometries = new Set();
    const customerMeshes = new Set();

    customer.traverse(object => {
        if (!object.isMesh) return;
        geometries.add(object.geometry);
        customerMeshes.add(object);
        if (ownedMaterials.delete(object.material)) object.material.dispose();
    });

    geometries.forEach(geometry => geometry.dispose());
    for (let index = interactiveMeshes.length - 1; index >= 0; index--) {
        if (customerMeshes.has(interactiveMeshes[index])) {
            interactiveMeshes.splice(index, 1);
        }
    }

    scene.remove(customer);
    removeCustomerMeal(customer);
    customer.userData.bubble?.material.map.dispose();
    customer.userData.bubble?.material.dispose();
}

function animateCustomers(deltaSeconds, time) {
    for (let index = customers.length - 1; index >= 0; index--) {
        const customer = customers[index];
        const data = customer.userData;
        let arrived = false;
        const isWalking = [
            "arriving",
            "toCounter",
            "toSeat",
            "leaving"
        ].includes(data.state);

        data.stateTime += deltaSeconds;
        if (data.ordered && !data.deliveryCompleted) {
            data.serviceWaitSeconds += deltaSeconds;
        }

        if (isWalking) {
            const target = data.targetPosition;
            const dx = target.x - customer.position.x;
            const dz = target.y - customer.position.z;
            const distance = Math.hypot(dx, dz);
            const step = 2.4 * deltaSeconds;

            if (distance <= step || distance === 0) {
                customer.position.x = target.x;
                customer.position.z = target.y;
                arrived = true;
            } else {
                customer.position.x += (dx / distance) * step;
                customer.position.z += (dz / distance) * step;
                customer.rotation.y = Math.atan2(dx, dz);
            }

            customer.position.y =
                Math.abs(Math.sin(time * 0.012 + data.walkPhase)) * 0.06;
        } else {
            const isSeated =
                data.state === "waiting" || data.state === "beingServed";
            customer.position.y = isSeated
                ? 0.4 + Math.sin(time * 0.003 + data.walkPhase) * 0.015
                : data.state === "eating" || data.state === "paying"
                    ? 0.4
                    : 0;
        }

        data.head.position.y = data.baseHeadY;
        data.head.rotation.x = 0;
        data.body.scale.y = data.baseBodyScaleY;

        if (data.state === "arriving" && arrived) {
            const seat = customerSeats[data.seatIndex];
            setCustomerDestination(customer, "toCounter", seat.counterX, -1.8);
        } else if (data.state === "toCounter" && arrived) {
            data.state = "ordering";
            data.stateTime = 0;
            customer.rotation.y = Math.PI;
            showCustomerBubble(customer, `I'd like: ${data.order.name}`);
            updateRegisterDisplay();
            showMessage(`${data.type} ordered ${data.order.name}!`);
        } else if (data.state === "toSeat" && arrived) {
            data.state = "waiting";
            data.stateTime = 0;
            customer.position.y = 0.4;
            customer.scale.y = characterScale * 0.78;
            customer.rotation.y = customerSeats[data.seatIndex].rotation;
            showMessage(
                `${data.type} is seated and waiting for ${data.order.name}.`
            );
        } else if (data.state === "eating") {
            const bite = Math.sin(data.stateTime * 9);
            data.head.position.y = data.baseHeadY + Math.abs(bite) * 0.06;
            data.head.rotation.x = bite * 0.08;
            data.body.scale.y = data.baseBodyScaleY * (1 + Math.abs(bite) * 0.025);

            if (data.stateTime >= 4) {
                data.state = "paying";
                data.stateTime = 0;
                removeCustomerMeal(customer);
                const opinion = getCustomerOpinion(customer);
                showCustomerBubble(customer, opinion.bubble);
                createPaymentCoins(customer);
                showMessage(
                    `${data.type}: "${opinion.message}" Left ${data.order.price} coins on the table. Click them to collect!`
                );
            }
        } else if (data.state === "paying" && data.stateTime >= 2) {
            customer.scale.y = characterScale;
            customer.position.y = 0;
            setCustomerDestination(
                customer,
                "leaving",
                -10,
                0
            );
        } else if (data.state === "leaving" && arrived) {
            removeCustomer(customer);
            customers.splice(index, 1);
        }
    }
}

// =====================================
// 🍰 BAKING SYSTEM
// =====================================

const bakingRecipes = {
    1: {
        appliance: "oven",
        buttonLabel: "CAKE",
        inventoryKey: "cakes",
        name: "strawberry cake",
        ingredients: { strawberries: 2, flour: 2 }
    },
    2: {
        appliance: "oven",
        buttonLabel: "CUPCAKE",
        inventoryKey: "cupcakes",
        name: "pink cupcake",
        ingredients: { flour: 1, sugar: 1 }
    },
    3: {
        appliance: "blender",
        buttonLabel: "MILKSHAKE",
        inventoryKey: "milkshakes",
        name: "strawberry milkshake",
        ingredients: { strawberries: 1, milk: 1 }
    },
    4: {
        appliance: "oven",
        buttonLabel: "COOKIES",
        inventoryKey: "cookies",
        name: "honey cookies",
        ingredients: { flour: 2, sugar: 1, honey: 1 }
    },
    5: {
        appliance: "blender",
        buttonLabel: "LEMONADE",
        inventoryKey: "lemonades",
        name: "sparkle lemonade",
        ingredients: { lemons: 2, sugar: 1 }
    }
};

const ingredientPacks = {
    strawberries: { amount: 5, price: 10 },
    milk: { amount: 5, price: 8 },
    flour: { amount: 5, price: 6 },
    sugar: { amount: 5, price: 6 },
    honey: { amount: 5, price: 8 },
    lemons: { amount: 5, price: 7 }
};

function renderRecipeMenu() {
    const menu = document.getElementById("recipe-menu");
    const buttons = document.getElementById("baking-recipe-buttons");
    menu.replaceChildren();
    buttons.replaceChildren();

    for (const [recipeId, details] of Object.entries(bakingRecipes)) {
        const order = customerMenu.find(
            item => item.inventoryKey === details.inventoryKey
        );
        if (!order) {
            throw new Error(`Missing customer menu item for ${details.inventoryKey}`);
        }

        const row = document.createElement("div");
        row.className = "recipe-menu-item";

        const title = document.createElement("strong");
        title.textContent = order.name;
        const ingredients = document.createElement("span");
        ingredients.textContent = Object.entries(details.ingredients)
            .map(([ingredient, amount]) => `${amount} ${ingredient}`)
            .join(", ");
        const ingredientCost = Math.ceil(
            Object.entries(details.ingredients).reduce(
                (total, [ingredient, amount]) =>
                    total + amount * ingredientPacks[ingredient].price / ingredientPacks[ingredient].amount,
                0
            )
        );
        const value = document.createElement("small");
        value.textContent = `Ingredients ~${ingredientCost} coins · Sale ${order.price} coins`;
        row.append(title, ingredients, value);
        menu.append(row);

        const button = document.createElement("button");
        button.dataset.recipeId = recipeId;
        button.onclick = () => bake(Number(recipeId));
        buttons.append(button);
    }

    updateRecipeButtonLabels();
}

function updateRecipeButtonLabels() {
    document.querySelectorAll("[data-recipe-id]").forEach(button => {
        const details = bakingRecipes[button.dataset.recipeId];
        const order = customerMenu.find(
            item => item.inventoryKey === details.inventoryKey
        );
        const action = details.appliance === "oven" ? "Bake" : "Make";
        button.textContent = game.storeOpen
            ? `${action} ${order.name}`
            : `Prepare ${order.name} for counter`;
    });
}

function getReservedIngredients() {
    const reservations = {};
    const jobs = orderQueue.filter(job => !job.useStock);
    if (fairyTask?.type === "bake") jobs.push(fairyTask);

    for (const job of jobs) {
        for (const [ingredient, amount] of Object.entries(
            bakingRecipes[job.recipe].ingredients
        )) {
            reservations[ingredient] = (reservations[ingredient] || 0) + amount;
        }
    }

    return reservations;
}

function getReservedStock(inventoryKey) {
    return orderQueue.filter(
        job => job.useStock && job.customer.userData.order.inventoryKey === inventoryKey
    ).length;
}

function updateOrderQueueDisplay() {
    const display = document.getElementById("order-queue");
    if (!display) return;

    const activeOrder = fairyTask?.customer?.userData.order.name ||
        (fairyTask?.prep ? bakingRecipes[fairyTask.recipe].name : null);
    const activeStatus = fairyTask?.type === "bake"
        ? fairyTask.prep ? "Preparing stock" : "Preparing"
        : "Delivering";
    const nextOrders = orderQueue.map(job =>
        job.prep
            ? `${bakingRecipes[job.recipe].name} for counter`
            : job.customer.userData.order.name
    );
    const lines = [
        activeOrder ? `${activeStatus}: ${activeOrder}` : null,
        nextOrders.length ? `Up next: ${nextOrders.join(", ")}` : "No queued orders"
    ];
    display.textContent = lines.filter(Boolean).join(" | ");
}

function startQueuedBake(job) {
    const details = bakingRecipes[job.recipe];
    let appliance = furniture.find(
        item => item.userData.furnitureType === details.appliance
    );

    if (!appliance) {
        const spot = applianceSpots[details.appliance];
        appliance = createAppliance(details.appliance, spot.x, spot.z);
        furniture.push(appliance);
    }

    fairyTask = {
        type: "bake",
        recipe: job.recipe,
        customer: job.customer,
        prep: job.prep === true,
        appliance: details.appliance,
        targetX: appliance.position.x,
        targetZ: appliance.position.z + 1.2
    };
    showMessage(job.prep
        ? `Walking to the ${details.appliance} to prepare ${details.name} for the counter...`
        : `Walking to the ${details.appliance} to make ${details.name} for your customer...`
    );
}

function processOrderQueue() {
    if (fairyTask) {
        updateOrderQueueDisplay();
        return;
    }

    while (orderQueue.length) {
        const job = orderQueue.shift();
        const customer = job.customer;

        if (job.prep) {
            startQueuedBake(job);
            updateOrderQueueDisplay();
            return;
        }

        if (!customers.includes(customer) || customer.userData.state !== "waiting") {
            customer.userData.orderQueued = false;
            continue;
        }

        if (job.useStock) {
            startCustomerDelivery(
                customer,
                `Serving the ${customer.userData.order.name} from stock...`
            );
        } else {
            startQueuedBake(job);
        }

        updateOrderQueueDisplay();
        return;
    }

    updateOrderQueueDisplay();
}

function bake(recipe) {
    const details = bakingRecipes[recipe];
    if (!details) {
        showMessage("That recipe is unavailable!");
        return;
    }

    if (!game.storeOpen) {
        if (!game.appliances[details.appliance]) {
            showMessage(
                `Buy the ${details.appliance} in Decorate before preparing ${details.name}!`
            );
            return;
        }

        const reservations = getReservedIngredients();
        const missingIngredient = Object.entries(details.ingredients).find(
            ([ingredient, amount]) =>
                game.inventory[ingredient] - (reservations[ingredient] || 0) < amount
        );
        if (missingIngredient) {
            showMessage(`Not enough ${missingIngredient[0]} to prepare ${details.name}!`);
            return;
        }

        orderQueue.push({ recipe, customer: null, useStock: false, prep: true });
        updateOrderQueueDisplay();
        if (fairyTask) {
            showMessage(`Queued ${details.name} for the counter.`);
        } else {
            processOrderQueue();
        }
        return;
    }

    const customer = customers.find(
        current =>
            current.userData.state === "waiting" &&
            !current.userData.orderQueued &&
            current.userData.order.inventoryKey === details.inventoryKey
    );
    if (!customer) {
        showMessage(
            `No seated customer is waiting for ${details.name}. Ring orders and wait for customers to sit!`
        );
        return;
    }

    const useStock =
        game.inventory[details.inventoryKey] - getReservedStock(details.inventoryKey) > 0;
    if (!useStock && !game.appliances[details.appliance]) {
        showMessage(
            `Buy the ${details.appliance} in Decorate before making ${details.name}!`
        );
        return;
    }

    if (!useStock) {
        const reservations = getReservedIngredients();
        const missingIngredient = Object.entries(details.ingredients).find(
            ([ingredient, amount]) =>
                game.inventory[ingredient] - (reservations[ingredient] || 0) < amount
        );

        if (missingIngredient) {
            showMessage(`Not enough ${missingIngredient[0]} for another ${details.name}!`);
            return;
        }
    }

    customer.userData.orderQueued = true;
    orderQueue.push({ recipe, customer, useStock });
    updateOrderQueueDisplay();

    if (fairyTask) {
        showMessage(
            `Queued ${details.name} for ${customer.userData.type}. The fairy will get to it next!`
        );
    } else {
        processOrderQueue();
    }
}

function finishBaking(recipe, customer, prep = false) {
    const details = bakingRecipes[recipe];

    for (const [ingredient, amount] of Object.entries(details.ingredients)) {
        game.inventory[ingredient] -= amount;
    }
    game.inventory[details.inventoryKey]++;

    updateInventory();
    syncCounterStockDisplay();

    if (customer?.userData.state === "waiting") {
        startCustomerDelivery(
            customer,
            `The ${details.name} is ready! The fairy is taking it to your customer.`
        );
    } else {
        showMessage(prep
            ? `The ${details.name} is ready on the counter! Click it to serve a matching customer.`
            : `The ${details.name} is ready!`
        );
        processOrderQueue();
    }
}

// =====================================
// 💗 SERVING CUSTOMERS
// =====================================

function startCustomerDelivery(customer, message) {
    const order = customer.userData.order;
    const inv = game.inventory;

    if (inv[order.inventoryKey] <= 0) {
        customer.userData.orderQueued = false;
        showMessage(`Bake a ${order.name} for your customer first!`);
        updateOrderQueueDisplay();
        processOrderQueue();
        return;
    }

    inv[order.inventoryKey]--;
    syncCounterStockDisplay();
    customer.userData.orderQueued = false;
    customer.userData.state = "beingServed";
    customer.userData.stateTime = 0;
    customer.userData.deliveredOrderKey = order.inventoryKey;

    const seat = customerSeats[customer.userData.seatIndex];
    fairyTask = {
        type: "delivery",
        phase: "walking",
        customer,
        targetX: seat.x + (seat.x < 0 ? 1.4 : -1.4),
        targetZ: 3
    };

    updateInventory();
    updateOrderQueueDisplay();
    showMessage(message || `Taking the ${order.name} to your customer! 🧚`);
}

function serveCounterStock(inventoryKey) {
    const customer = customers.find(
        current =>
            current.userData.state === "waiting" &&
            !current.userData.orderQueued &&
            current.userData.order.inventoryKey === inventoryKey
    );

    if (!customer) {
        const order = customerMenu.find(item => item.inventoryKey === inventoryKey);
        showMessage(`No seated customer is waiting for ${order?.name || "that item"} yet.`);
        return;
    }

    serveCustomer(customer);
}

function serveCustomer(targetCustomer) {
    if (fairyTask) {
        showMessage("The fairy is busy right now!");
        return;
    }

    const customer = targetCustomer || customers.find(
        current =>
            current.userData.state === "waiting" &&
            !current.userData.orderQueued
    );

    if (!customer) {
        showMessage(
            customers.length === 0
                ? "No customers are in the cafe!"
                : "Your customers are still getting settled!"
        );
        return;
    }

    if (customer.userData.state !== "waiting") {
        showMessage(
            customer.userData.state === "ordering"
                ? "Ring up this customer's order first!"
                : "Wait until this customer is seated and ready!"
        );
        return;
    }

    if (customer.userData.orderQueued) {
        showMessage("This customer's order is already in the queue!");
        return;
    }

    const order = customer.userData.order;

    if (
        game.inventory[order.inventoryKey] - getReservedStock(order.inventoryKey) > 0
    ) {
        startCustomerDelivery(customer);
        return;
    }

    const recipe = Object.values(bakingRecipes).find(
        details => details.inventoryKey === order.inventoryKey
    );
    if (!recipe || !game.appliances[recipe.appliance]) {
        showMessage(
            `This customer wants ${order.name}. Buy the ${recipe?.appliance || "required appliance"} in Decorate, then click its button!`
        );
        return;
    }

    showMessage(
        `To serve this ${order.name}, click ${recipe.buttonLabel} on the ${recipe.appliance}.`
    );
}

// =====================================
// 🌷 FURNITURE DECORATING
// =====================================

function canEditFurniture() {
    if (isEditMode) return true;
    showMessage("Enter Edit Mode before buying or moving cafe furniture.");
    return false;
}

function shouldStoreNewDecor() {
    return document.getElementById("store-new-decor")?.checked === true;
}

function getDecorSaleValue(item) {
    if (Number.isFinite(item.saleValue)) {
        return Math.max(0, Math.floor(item.saleValue));
    }

    if (item.type === "flower") return Math.floor(15 / 2);
    if (item.type === "oven" || item.type === "blender") {
        return Math.floor(applianceCosts[item.type] / 2);
    }
    if (item.type === "tableSet") {
        const seatCapacity = item.seatCapacity === 2 ? 2 : 4;
        const chairCount = Math.min(
            seatCapacity,
            item.chairSlots?.length ?? seatCapacity
        );
        return Math.floor(
            (tableSetCosts[seatCapacity] * chairCount) / (seatCapacity * 2)
        );
    }
    if (item.type === "chair") {
        const seatCapacity = item.seatCapacity === 2 ? 2 : 4;
        return Math.floor(
            tableSetCosts[seatCapacity] / (seatCapacity * 2)
        );
    }
    return 0;
}

function getDecorStorageKey(item) {
    if (item.type === "tableSet") {
        return `tableSet:${item.seatCapacity}:${item.chairSlots.length}`;
    }
    return item.type;
}

function getDecorStorageLabel(key) {
    if (key.startsWith("tableSet:")) {
        const [, capacity, chairCount] = key.split(":").map(Number);
        return `${capacity}-seat table with ${chairCount} chair${chairCount === 1 ? "" : "s"}`;
    }
    return {
        flower: "Flower",
        chair: "Chair",
        oven: "Oven",
        blender: "Blender"
    }[key] || key;
}

function getPlacedDecorLabel(item) {
    if (item.userData.furnitureType === "table") {
        const chairCount = customerSeats.filter(
            seat => seat.tableRef === item
        ).length;
        return `Table with ${chairCount} chair${chairCount === 1 ? "" : "s"}`;
    }
    return {
        flower: "Flower",
        chair: "Chair",
        oven: "Oven",
        blender: "Blender"
    }[item.userData.furnitureType] || "Decoration";
}

function hasOpenTableSeat() {
    return tableSets.some(table =>
        tableSeatPositions
            .slice(0, table.userData.seatCapacity)
            .some((_, slotIndex) =>
                isTableSeatSlotAvailable(table, slotIndex)
            )
    );
}

function canPlaceStoredDecor(item) {
    if (item.type === "tableSet") return Boolean(getAvailableTableSpot());
    if (item.type === "chair") return hasOpenTableSeat();
    if (item.type === "oven" || item.type === "blender") {
        return !game.appliances[item.type] &&
            !furniture.some(placed => placed.userData.furnitureType === item.type);
    }
    return item.type === "flower";
}

function updateDecorStorageOptions() {
    const storageList = document.getElementById("decor-storage-list");
    const selectedLabel = document.getElementById("selected-decor-label");
    const storeButton = document.getElementById("store-selected-decor");
    const rotateButton = document.getElementById("rotate-selected-decor");
    const storeNewCheckbox = document.getElementById("store-new-decor");
    const hasSelection = selectedDecor && furniture.includes(selectedDecor);

    if (storeNewCheckbox) storeNewCheckbox.disabled = !isEditMode;
    if (selectedLabel) {
        selectedLabel.textContent = hasSelection
            ? `Selected: ${getPlacedDecorLabel(selectedDecor)}`
            : "Select a placed item to store it.";
    }
    if (storeButton) {
        storeButton.disabled = !isEditMode || !hasSelection;
        storeButton.textContent = hasSelection
            ? `Store ${getPlacedDecorLabel(selectedDecor)}`
            : "Store Selected Item";
    }
    if (rotateButton) {
        rotateButton.disabled = !isEditMode || !hasSelection;
    }
    if (!storageList) return;

    const counts = new Map();
    for (const item of decorStorage) {
        const key = getDecorStorageKey(item);
        counts.set(key, (counts.get(key) || 0) + 1);
    }

    storageList.innerHTML = counts.size
        ? [...counts].map(([key, count]) => {
            const item = decorStorage.find(
                stored => getDecorStorageKey(stored) === key
            );
            const saleValue = getDecorSaleValue(item);
            return `<div class="decor-storage-row"><span>${getDecorStorageLabel(key)} × ${count}</span><div class="decor-storage-actions"><button type="button" data-place-storage="${key}" ${!isEditMode || !canPlaceStoredDecor(item) ? "disabled" : ""}>Place</button><button type="button" data-sell-storage="${key}">Sell (${saleValue} coins)</button></div></div>`;
        }).join("")
        : "<p>Storage is empty.</p>";
}

function removePlacedDecor(item) {
    const itemMeshes = new Set();
    item.traverse(object => {
        if (!object.isMesh) return;
        itemMeshes.add(object);
        object.geometry.dispose();
    });

    for (let index = interactiveMeshes.length - 1; index >= 0; index--) {
        if (itemMeshes.has(interactiveMeshes[index])) {
            interactiveMeshes.splice(index, 1);
        }
    }

    scene.remove(item);
    const furnitureIndex = furniture.indexOf(item);
    if (furnitureIndex !== -1) furniture.splice(furnitureIndex, 1);
    if (selectedDecor === item) selectedDecor = null;
}

function removeTableSeat(seat) {
    const seatIndex = customerSeats.indexOf(seat);
    if (seatIndex === -1) return;
    customerSeats.splice(seatIndex, 1);
    tablePaymentCounts.splice(seatIndex, 1);
}

function rotateSelectedDecor() {
    if (!canEditFurniture()) return;
    if (!selectedDecor || !furniture.includes(selectedDecor)) {
        showMessage("Select a placed decoration first.");
        return;
    }

    selectedDecor.rotation.y += Math.PI / 4;
    if (selectedDecor.userData.furnitureType === "table") {
        placeTableChairs(selectedDecor);
    } else if (
        selectedDecor.userData.furnitureType === "chair" &&
        selectedDecor.userData.seat
    ) {
        updateTableSeat(selectedDecor.userData.seat);
    }

    layoutDirty = true;
    updateStoreDoor();
    updateDecorationOptions();
    showMessage("Decoration rotated 45 degrees. Save & Exit Edit to keep it.");
}

function storeSelectedDecor() {
    if (!canEditFurniture()) return;
    if (!selectedDecor || !furniture.includes(selectedDecor)) {
        showMessage("Select a placed decoration first.");
        return;
    }

    const type = selectedDecor.userData.furnitureType;
    if (type === "table") {
        const seats = customerSeats.filter(seat => seat.tableRef === selectedDecor);
        if (!seats.length) {
            showMessage("A table needs at least one chair before it can be stored.");
            return;
        }
        const chairSlots = seats
            .map(seat => seat.slotIndex)
            .sort((a, b) => a - b);
        decorStorage.push({
            type: "tableSet",
            x: selectedDecor.position.x,
            z: selectedDecor.position.z,
            rotation: selectedDecor.rotation.y,
            seatCapacity: selectedDecor.userData.seatCapacity,
            chairSlots,
            saleValue: getDecorSaleValue({
                type: "tableSet",
                seatCapacity: selectedDecor.userData.seatCapacity,
                chairSlots
            })
        });
        for (const seat of [...seats]) {
            removeTableSeat(seat);
            removePlacedDecor(seat.chairRef);
        }
        const tableIndex = tableSets.indexOf(selectedDecor);
        if (tableIndex !== -1) tableSets.splice(tableIndex, 1);
        removePlacedDecor(selectedDecor);
    } else if (type === "chair") {
        const seat = selectedDecor.userData.seat;
        if (!seat?.tableRef) {
            showMessage("Chairs can only be stored when paired with a table.");
            return;
        }
        const tableChairCount = customerSeats.filter(
            current => current.tableRef === seat.tableRef
        ).length;
        if (tableChairCount <= 1) {
            showMessage("Store the table with its last chair by selecting the table.");
            return;
        }
        decorStorage.push({
            type: "chair",
            x: selectedDecor.position.x,
            z: selectedDecor.position.z,
            rotation: selectedDecor.rotation.y,
            tableId: seat.tableRef.userData.tableId,
            slotIndex: seat.slotIndex,
            seatCapacity: seat.tableRef.userData.seatCapacity,
            saleValue: getDecorSaleValue({
                type: "chair",
                seatCapacity: seat.tableRef.userData.seatCapacity
            })
        });
        removeTableSeat(seat);
        removePlacedDecor(selectedDecor);
    } else if (type === "flower") {
        decorStorage.push({
            type,
            x: selectedDecor.position.x,
            z: selectedDecor.position.z,
            rotation: selectedDecor.rotation.y,
            color: selectedDecor.userData.flowerColor || "#ff91c7",
            isDefault: selectedDecor.userData.isDefault === true,
            saleValue: getDecorSaleValue({ type: "flower" })
        });
        removePlacedDecor(selectedDecor);
    } else if (type === "oven" || type === "blender") {
        decorStorage.push({
            type,
            x: selectedDecor.position.x,
            z: selectedDecor.position.z,
            rotation: selectedDecor.rotation.y,
            saleValue: getDecorSaleValue({ type })
        });
        game.appliances[type] = false;
        removePlacedDecor(selectedDecor);
    } else {
        showMessage("That decoration cannot be stored.");
        return;
    }

    layoutDirty = true;
    selectedDecor = null;
    updateCoins();
    updateStoreDoor();
    updateDecorationOptions();
    showMessage("Decoration moved into storage. Save & Exit Edit to keep it.");
}

function placeStoredDecor(key) {
    if (!canEditFurniture()) return;
    const itemIndex = decorStorage.findIndex(
        item => getDecorStorageKey(item) === key
    );
    if (itemIndex === -1) return;

    const item = decorStorage[itemIndex];
    if (!canPlaceStoredDecor(item)) {
        showMessage("There isn't room for that item right now.");
        return;
    }

    let placedItem;
    if (item.type === "flower") {
        placedItem = createFlower(item.x, item.z, item.color || "#ff91c7");
        placedItem.rotation.y = item.rotation || 0;
        placedItem.userData.isDefault = item.isDefault === true;
        furniture.push(placedItem);
    } else if (item.type === "oven" || item.type === "blender") {
        placedItem = createAppliance(item.type, item.x, item.z);
        placedItem.rotation.y = item.rotation || 0;
        furniture.push(placedItem);
        game.appliances[item.type] = true;
    } else if (item.type === "tableSet") {
        const spot = getAvailableTableSpot();
        if (!spot) {
            showMessage("There is no room to place that table yet.");
            return;
        }
        placedItem = createTableSet(
            spot.x,
            spot.z,
            item.seatCapacity,
            null,
            item.chairSlots
        );
        placedItem.rotation.y = Number.isFinite(item.rotation) ? item.rotation : 0;
        placeTableChairs(placedItem);
    } else if (item.type === "chair") {
        const chair = createChair(item.x, item.z, item.rotation || 0);
        furniture.push(chair);
        registerTableSeat(null, chair);
        if (!pairChairWithNearestTable(chair, true)) {
            removeTableSeat(chair.userData.seat);
            removePlacedDecor(chair);
            showMessage("There isn't an open seat at a table for that chair.");
            return;
        }
        chair.rotation.y = Number.isFinite(item.rotation)
            ? item.rotation
            : chair.rotation.y;
        updateTableSeat(chair.userData.seat);
        placedItem = chair;
    }

    decorStorage.splice(itemIndex, 1);
    selectedDecor = placedItem || null;
    layoutDirty = true;
    updateStoreDoor();
    updateDecorationOptions();
    showMessage("Decoration placed. Save & Exit Edit to keep it.");
}

function sellStoredDecor(key) {
    const itemIndex = decorStorage.findIndex(
        item => getDecorStorageKey(item) === key
    );
    if (itemIndex === -1) return;

    const [item] = decorStorage.splice(itemIndex, 1);
    const saleValue = getDecorSaleValue(item);
    game.coins += saleValue;

    updateCoins();
    updateDecorationOptions();
    showMessage(`Sold ${getDecorStorageLabel(key)} for ${saleValue} coins.`);
}

function buyDecoration() {
    if (!canEditFurniture()) return;

    if (game.coins < 15) {
        showMessage("You need 15 coins!");
        return;
    }

    game.coins -= 15;

    const x = Math.random() * 10 - 5;
    const z = Math.random() * 10 - 5;
    if (shouldStoreNewDecor()) {
        decorStorage.push({
            type: "flower",
            x,
            z,
            color: "#ff91c7",
            saleValue: getDecorSaleValue({ type: "flower" })
        });
    } else {
        furniture.push(createFlower(x, z, "#ff91c7"));
    }
    layoutDirty = true;

    updateCoins();
    updateStoreDoor();
    updateDecorationOptions();

    showMessage(
        shouldStoreNewDecor()
            ? "New flower added to decor storage! 🌸"
            : "New magical flower decoration! 🌸"
    );
}

function buyTableSet() {
    if (!canEditFurniture()) return;

    const storePurchase = shouldStoreNewDecor();
    const spot = storePurchase ? null : getAvailableTableSpot();
    if (!storePurchase && !spot) {
        showMessage("There is no room for another table set!");
        return;
    }

    const chairCount = Number(
        document.getElementById("table-seat-count")?.value
    );
    const cost = tableSetCosts[chairCount];
    if (!cost) {
        showMessage("Choose a two- or four-chair table set!");
        return;
    }

    if (game.coins < cost) {
        showMessage(`You need ${cost} coins to buy that table set!`);
        return;
    }

    game.coins -= cost;
    if (storePurchase) {
        const chairSlots = Array.from(
            { length: chairCount },
            (_, index) => index
        );
        const storedItem = {
            type: "tableSet",
            x: spot?.x ?? 0,
            z: spot?.z ?? 0,
            seatCapacity: chairCount,
            chairSlots,
            saleValue: Math.floor(cost / 2)
        };
        decorStorage.push(storedItem);
    } else {
        createTableSet(spot.x, spot.z, chairCount);
    }
    layoutDirty = true;

    updateCoins();
    updateStoreDoor();
    updateDecorationOptions();
    showMessage(storePurchase
        ? `Table with ${chairCount} chairs added to decor storage!`
        : `Added a table with ${chairCount} chairs to your cafe!`);
}

function buyIngredients(ingredient) {
    const pack = ingredientPacks[ingredient];

    if (!pack) {
        showMessage("Those ingredients are unavailable!");
        return;
    }

    if (game.coins < pack.price) {
        showMessage(`You need ${pack.price} coins to buy ${ingredient}!`);
        return;
    }

    game.coins -= pack.price;
    game.inventory[ingredient] += pack.amount;

    updateCoins();
    updateInventory();
    showMessage(`Bought ${pack.amount} ${ingredient} for ${pack.price} coins!`);
}

function buyAppliance(type) {
    if (!canEditFurniture()) return;

    const cost = applianceCosts[type];

    if (!cost) {
        showMessage("That appliance is unavailable!");
        return;
    }

    if (
        game.appliances[type] ||
        decorStorage.some(item => item.type === type)
    ) {
        showMessage(`Your cafe already has a ${type}!`);
        return;
    }

    if (game.coins < cost) {
        showMessage(`You need ${cost} coins to buy the ${type}!`);
        return;
    }

    game.coins -= cost;
    const spot = applianceSpots[type];
    if (shouldStoreNewDecor()) {
        decorStorage.push({
            type,
            x: spot.x,
            z: spot.z,
            saleValue: getDecorSaleValue({ type })
        });
    } else {
        game.appliances[type] = true;
        furniture.push(createAppliance(type, spot.x, spot.z));
    }
    layoutDirty = true;

    updateCoins();
    updateStoreDoor();
    updateDecorationOptions();
    showMessage(shouldStoreNewDecor()
        ? `Your new ${type} is in decor storage!`
        : `Your new ${type} is ready to use!`);
}

function updateDecorationOptions() {
    const flowerButton = document.getElementById("buy-flower");
    if (flowerButton) {
        const storePurchase = shouldStoreNewDecor();
        flowerButton.disabled = !isEditMode;
        flowerButton.textContent = isEditMode
            ? `${storePurchase ? "Store" : "Buy"} Flower (15 coins)`
            : "Enter Edit Mode to buy a flower";
    }

    const seatCountSelect = document.getElementById("table-seat-count");
    if (seatCountSelect) {
        seatCountSelect.disabled = !isEditMode;
    }
    for (const type of ["oven", "blender"]) {
        const button = document.getElementById(`buy-${type}`);
        if (!button) continue;

        const stored = decorStorage.some(item => item.type === type);
        const storePurchase = shouldStoreNewDecor();
        button.disabled = game.appliances[type] || stored || !isEditMode;
        button.textContent = game.appliances[type]
            ? `${type[0].toUpperCase()}${type.slice(1)} owned`
            : stored
                ? `${type[0].toUpperCase()}${type.slice(1)} in storage`
                : isEditMode
                    ? `${storePurchase ? "Store" : "Buy"} ${type[0].toUpperCase()}${type.slice(1)} (${applianceCosts[type]} coins)`
                    : `Enter Edit Mode to buy ${type}`;
    }

    const tableButton = document.getElementById("buy-table-set");
    if (tableButton) {
        const hasSpace = Boolean(getAvailableTableSpot());
        const chairCount = Number(
            document.getElementById("table-seat-count")?.value
        );
        const cost = tableSetCosts[chairCount];
        const storePurchase = shouldStoreNewDecor();
        tableButton.disabled = (!hasSpace && !storePurchase) || !isEditMode;
        tableButton.textContent = !hasSpace && !storePurchase
            ? "All table spaces filled"
            : isEditMode
                ? `${storePurchase ? "Store" : "Buy"} Table + ${chairCount} Chairs (${cost} coins)`
                : "Enter Edit Mode to buy a table";
    }
    updateDecorStorageOptions();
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
// 🏡 GAME PANEL
// =====================================

function openPanel(title, activeSection = null) {
    if (isEditMode && activeSection !== "decoration-options") {
        showMessage("Save & Exit Edit Mode before changing panels.");
        return;
    }

    document.getElementById("fairy-panel").style.display = "block";
    document.getElementById("panel-title").textContent = title;
    for (const section of [
        "baking-options",
        "inventory-options",
        "fairy-options",
        "decoration-options"
    ]) {
        document.getElementById(section).style.display =
            section === activeSection ? "block" : "none";
    }
    updateInventory();

    if (activeSection === "decoration-options") {
        updateDecorationOptions();
    }
}

function closePanel() {
    if (isEditMode) return;

    const panel = document.getElementById("fairy-panel");

    if (panel) {
        panel.style.display = "none";
    }
}

// =====================================
// 💾 SAVE KEYBOARD SHORTCUT
// =====================================

window.addEventListener("keydown", (event) => {
    if (["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName)) return;
    if (event.key === "Escape") closePanel();

    if (event.key === "1") changeOutfit(0);
    if (event.key === "2") changeOutfit(1);
    if (event.key === "3") changeOutfit(2);
    if (event.key === "4") changeOutfit(3);


if (event.key.toLowerCase() === "p") {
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
        <button id="close-panel" type="button" aria-label="Close panel">×</button>
        <h2 id="panel-title">🧁 Fairy Bakery</h2>

        <div id="baking-options">
            <h3>Today's Menu</h3>
            <p id="store-prep-info">Cafe is closed. Prepare food for the counter before opening.</p>
            <div id="recipe-menu"></div>
            <div id="baking-recipe-buttons"></div>
            <button id="serve-customer">Serve Customer</button>
            <div id="order-queue" aria-live="polite">No queued orders</div>
        </div>

        <div id="inventory-options">
            <h3>🎒 Inventory</h3>
            <div id="inventory"></div>
            <div id="ingredient-shop">
                <h3>🥣 Ingredient Shop</h3>
                <button id="buy-strawberries">Buy 5 Strawberries (10 coins)</button>
                <button id="buy-milk">Buy 5 Milk (8 coins)</button>
                <button id="buy-flour">Buy 5 Flour (6 coins)</button>
                <button id="buy-sugar">Buy 5 Sugar (6 coins)</button>
                <button id="buy-honey">Buy 5 Honey (8 coins)</button>
                <button id="buy-lemons">Buy 5 Lemons (7 coins)</button>
            </div>
        </div>

        <div id="fairy-options">
            <button id="outfit-button">Change Outfit</button>
            <button id="wings-button">Change Wings</button>
            <h3>Hair Style</h3>
            <div class="appearance-options">
                ${hairStyleNames.map((name, index) =>
                    `<button class="appearance-style-button" data-hair-style-index="${index}" aria-label="Set hairstyle to ${name}">${name}</button>`
                ).join("")}
            </div>
            <h3>Hair Color</h3>
            <div class="appearance-options">
                ${hairColors.map((option, index) =>
                    `<button class="appearance-color-button" data-hair-index="${index}" title="${option.name}" aria-label="Set hair to ${option.name}" style="--option-color: ${option.color}">${option.name}</button>`
                ).join("")}
            </div>
            <h3>Skin Tone</h3>
            <div class="appearance-options">
                ${skinColors.map((option, index) =>
                    `<button class="appearance-color-button" data-skin-index="${index}" title="${option.name}" aria-label="Set skin tone to ${option.name}" style="--option-color: ${option.color}">${option.name}</button>`
                ).join("")}
            </div>
        </div>

        <div id="decoration-options" style="display: none">
            <h3>🌷 Cafe Decorations</h3>
            <button id="edit-mode-button">🎨 Edit Cafe</button>
            <p>Enter Edit Mode to buy, arrange, or store decor. Select a placed item to put it away, or send new purchases straight to storage. Chairs snap to open table seats, and dragging a table carries its chairs. Save & Exit before opening the cafe.</p>
            <button id="buy-flower">Buy Flower (15 coins)</button>
            <label for="table-seat-count">New table seats</label>
            <select id="table-seat-count">
                <option value="2">2 chairs (25 coins)</option>
                <option value="4" selected>4 chairs (35 coins)</option>
            </select>
            <label id="store-new-decor-label">
                <input id="store-new-decor" type="checkbox">
                Put new purchases in storage
            </label>
            <button id="buy-table-set">Buy Table + 4 Chairs (35 coins)</button>
            <button id="buy-oven">Buy Oven (25 coins)</button>
            <button id="buy-blender">Buy Blender (20 coins)</button>
            <h3>🧺 Decor Storage</h3>
            <p>Sell stored decor for half its purchase price.</p>
            <p id="selected-decor-label">Select a placed item to store it.</p>
            <button id="rotate-selected-decor" disabled>Rotate Selected Item ↻ 45°</button>
            <button id="store-selected-decor" disabled>Store Selected Item</button>
            <div id="decor-storage-list"></div>
        </div>

    </div>

    <div id="camera-controls">
        <button id="zoom-in">＋ Zoom</button>
        <button id="zoom-out">－ Zoom</button>
        <button id="rotate-left">↶ Rotate</button>
        <button id="rotate-right">↷ Rotate</button>
    </div>
`;

document.body.appendChild(gameUI);
renderRecipeMenu();


// =====================================
// 🖱️ BUTTON CONNECTIONS
// =====================================

function bindClick(id, handler) {
    document.getElementById(id).onclick = handler;
}

bindClick("bake-button", () => openPanel("🧁 Fairy Bakery", "baking-options"));
bindClick("inventory-button", () => openPanel("🎒 Fairy Inventory", "inventory-options"));
bindClick("fairy-button", () => openPanel("🧚 Fairy Customization", "fairy-options"));
bindClick("decorate-button", () => openPanel("🌷 Cafe Decorations", "decoration-options"));
bindClick("edit-mode-button", toggleEditMode);
bindClick("cafe-button", () => {
    closePanel();
    toggleStore();
});
bindClick("close-panel", closePanel);
document.addEventListener("pointerdown", event => {
    const panel = document.getElementById("fairy-panel");
    if (
        panel &&
        panel.style.display !== "none" &&
        !panel.contains(event.target)
    ) {
        closePanel();
    }
});

bindClick("serve-customer", serveCustomer);
bindClick("outfit-button", () => changeOutfit((game.outfit + 1) % outfits.length));
bindClick("wings-button", changeWings);
document.querySelectorAll("[data-hair-index]").forEach(button => {
    button.onclick = () => changeHair(Number(button.dataset.hairIndex));
});
document.querySelectorAll("[data-hair-style-index]").forEach(button => {
    button.onclick = () => changeHairStyle(Number(button.dataset.hairStyleIndex));
});
document.querySelectorAll("[data-skin-index]").forEach(button => {
    button.onclick = () => changeSkin(Number(button.dataset.skinIndex));
});
bindClick("buy-flower", buyDecoration);
bindClick("buy-table-set", buyTableSet);
bindClick("rotate-selected-decor", rotateSelectedDecor);
bindClick("store-selected-decor", storeSelectedDecor);
document.getElementById("table-seat-count").addEventListener(
    "change",
    updateDecorationOptions
);
document.getElementById("store-new-decor").addEventListener(
    "change",
    updateDecorationOptions
);
document.getElementById("decor-storage-list").addEventListener("click", event => {
    const button = event.target.closest(
        "[data-place-storage], [data-sell-storage]"
    );
    if (!button) return;
    if (button.dataset.placeStorage) {
        placeStoredDecor(button.dataset.placeStorage);
    } else {
        sellStoredDecor(button.dataset.sellStorage);
    }
});

for (const type of Object.keys(applianceCosts)) {
    bindClick(`buy-${type}`, () => buyAppliance(type));
}
for (const ingredient of Object.keys(ingredientPacks)) {
    bindClick(`buy-${ingredient}`, () => buyIngredients(ingredient));
}

bindClick("rooms-button", unlockRoom);
bindClick("save-button", saveGame);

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

const cameraAdjustments = {
    "zoom-in": () => cameraDistance = Math.max(10, cameraDistance - 2),
    "zoom-out": () => cameraDistance = Math.min(32, cameraDistance + 2),
    "rotate-left": () => cameraAngle -= 0.3,
    "rotate-right": () => cameraAngle += 0.3
};

for (const [id, adjustCamera] of Object.entries(cameraAdjustments)) {
    bindClick(id, () => {
        adjustCamera();
        updateCamera();
    });
}

// =====================================
// 🖱️ MOUSE AND TOUCH CAMERA
// =====================================

let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let pointerStartX = 0;
let pointerStartY = 0;
let pointerMoved = false;
let selectedFurniture = null;
let draggingFurniture = false;
let furnitureDragStart = null;
const furnitureDragOffset = new THREE.Vector2();
const furnitureFloor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.02);

function setPointerRay(event) {
    const bounds = renderer.domElement.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return false;

    pointerPosition.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointerPosition.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
    raycaster.setFromCamera(pointerPosition, camera);
    return true;
}

function getInteractiveObject(event) {
    if (!setPointerRay(event)) return null;

    return raycaster.intersectObjects(interactiveMeshes, false)[0]?.object || null;
}

function getFurnitureAtPointer(event) {
    if (!setPointerRay(event)) return null;

    for (const intersection of raycaster.intersectObjects(furniture, true)) {
        let root = intersection.object;
        while (root.parent && root.parent !== scene) {
            root = root.parent;
        }
        if (furniture.includes(root)) return root;
    }

    return null;
}

function getFurnitureDragPoint(event) {
    if (!setPointerRay(event)) return null;
    return raycaster.ray.intersectPlane(furnitureFloor, new THREE.Vector3());
}

function interactWithScene(event) {
    const object = getInteractiveObject(event);
    if (!object) return;

    if (object.userData.interaction === "ring-order") {
        ringUpOrder();
    } else if (object.userData.interaction === "collect-payment") {
        collectPayment(object.userData.paymentPile);
    } else if (object.userData.interaction === "toggle-store") {
        toggleStore();
    } else if (object.userData.interaction === "serve-stock") {
        serveCounterStock(object.userData.inventoryKey);
    } else if (object.userData.interaction === "serve-customer") {
        serveCustomer(object.userData.customer);
    }
}

function finishFurnitureDrag() {
    if (!draggingFurniture || !selectedFurniture) return;

    if (selectedFurniture.userData.furnitureType === "table") {
        placeTableChairs(selectedFurniture);
    } else if (selectedFurniture.userData.furnitureType === "chair") {
        if (!pairChairWithNearestTable(selectedFurniture)) {
            selectedFurniture.position.set(
                furnitureDragStart.x,
                0,
                furnitureDragStart.z
            );
            selectedFurniture.rotation.y = furnitureDragStart.rotation;
            updateTableSeat(selectedFurniture.userData.seat);
            showMessage("Chairs must be placed at an open seat around a table.");
            selectedDecor = selectedFurniture;
            updateDecorationOptions();
            return;
        }
    }
    selectedDecor = selectedFurniture;
    layoutDirty = true;
    updateStoreDoor();
    updateDecorationOptions();
    showMessage("Furniture moved. Save your game to keep the new layout!");
}

renderer.domElement.addEventListener("pointerdown", event => {
    dragging = true;
    selectedFurniture = isEditMode ? getFurnitureAtPointer(event) : null;
    draggingFurniture = false;
    furnitureDragStart = selectedFurniture
        ? {
            x: selectedFurniture.position.x,
            z: selectedFurniture.position.z,
            rotation: selectedFurniture.rotation.y
        }
        : null;

    if (
        selectedFurniture &&
        ["table", "chair"].includes(selectedFurniture.userData.furnitureType) &&
        (customers.length > 0 || outstandingPayments.length > 0)
    ) {
        selectedFurniture = null;
        furnitureDragStart = null;
        showMessage("Finish serving customers and collecting payments before moving seating.");
    }

    if (selectedFurniture) {
        const point = getFurnitureDragPoint(event);
        if (point) {
            furnitureDragOffset.set(
                selectedFurniture.position.x - point.x,
                selectedFurniture.position.z - point.z
            );
        }
    }

    renderer.domElement.style.cursor = "grabbing";

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
    pointerStartX = event.clientX;
    pointerStartY = event.clientY;
    pointerMoved = false;

    renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener("pointermove", event => {
    if (!dragging) {
        renderer.domElement.style.cursor = getInteractiveObject(event)
            ? "pointer"
            : "grab";
        return;
    }

    const difference = event.clientX - lastMouseX;
    pointerMoved =
        pointerMoved ||
        Math.hypot(
            event.clientX - pointerStartX,
            event.clientY - pointerStartY
        ) > 6;

    if (selectedFurniture) {
        if (pointerMoved) {
            draggingFurniture = true;
            const point = getFurnitureDragPoint(event);
            if (point) {
                selectedFurniture.position.x = THREE.MathUtils.clamp(
                    point.x + furnitureDragOffset.x,
                    -8,
                    8
                );
                selectedFurniture.position.z = THREE.MathUtils.clamp(
                    point.z + furnitureDragOffset.y,
                    -8,
                    8
                );
            }
        }
        lastMouseX = event.clientX;
        lastMouseY = event.clientY;
        return;
    }

    cameraAngle -= difference * 0.008;

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    updateCamera();
});

renderer.domElement.addEventListener("pointerup", event => {
    if (draggingFurniture && selectedFurniture) {
        finishFurnitureDrag();
    } else if (isEditMode && dragging && !pointerMoved) {
        selectedDecor = selectedFurniture;
        updateDecorationOptions();
        if (selectedDecor) {
            showMessage(`${getPlacedDecorLabel(selectedDecor)} selected. Store it from Decorations.`);
        }
    } else if (!isEditMode && dragging && !pointerMoved) {
        interactWithScene(event);
    }
    dragging = false;
    selectedFurniture = null;
    draggingFurniture = false;
    furnitureDragStart = null;
    renderer.domElement.style.cursor = "grab";
});

renderer.domElement.addEventListener("pointercancel", () => {
    finishFurnitureDrag();
    dragging = false;
    selectedFurniture = null;
    draggingFurniture = false;
    furnitureDragStart = null;
    renderer.domElement.style.cursor = "grab";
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
syncCounterStockDisplay();
updateStoreDoor();

changeOutfit(game.outfit);
changeHair(game.hair);
changeHairStyle(game.hairStyle);
changeSkin(game.skin);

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
updateDecorationOptions();
updateOrderQueueDisplay();

// =====================================
// 🌟 MAIN GAME LOOP
// =====================================

let lastTime = 0;

function animate(time) {
    requestAnimationFrame(animate);

    const deltaSeconds = Math.min(
        Math.max((time - lastTime) / 1000, 0),
        0.05
    );
    if (game.storeOpen) {
        customerTimer += deltaSeconds;
    } else {
        customerTimer = 0;
    }

    lastTime = time;

    if (game.storeOpen && customerTimer >= 8) {
        customerTimer = 0;
        spawnCustomer();
    }

const moving = moveFairy(deltaSeconds);

animateStoreDoor(deltaSeconds);
animateFairy(time, moving);
animateCustomers(deltaSeconds, time);

renderer.render(scene, camera);
}

// =====================================
// 🚀 START GAME
// =====================================

updateCamera();

requestAnimationFrame(animate);

showMessage(game.storeOpen
    ? "The cafe is open! Ring orders at the register and serve your customers. 🌸"
    : "The cafe is closed. Prepare food, then click the door sign to open! 🌸"
);
