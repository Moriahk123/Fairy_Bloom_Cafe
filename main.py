import pygame
import asyncio
import random
import json
import os
import math

pygame.init()

WIDTH, HEIGHT = 1000, 700
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Fairy Bloom Cafe 🌸")
clock = pygame.time.Clock()

# Colors
PINK = (255, 190, 220)
PALE = (255, 235, 243)
PURPLE = (190, 160, 230)
DARK = (120, 75, 110)
WHITE = (255, 255, 255)
GOLD = (255, 215, 100)
GREEN = (150, 205, 155)
BROWN = (150, 105, 85)

font = pygame.font.SysFont("comicsansms", 23)
big = pygame.font.SysFont("comicsansms", 38, bold=True)
small = pygame.font.SysFont("comicsansms", 17)

SAVE_FILE = "fairy_bloom_save.json"

# Game data
coins = 50
level = 1
room = 1
fairy_outfit = 0
fairy_wings = 0

inventory = {
    "strawberries": 5,
    "milk": 5,
    "flour": 5,
    "sugar": 5,
    "flowers": 3,
    "cupcakes": 0,
    "cakes": 0,
    "milkshakes": 0
}

furniture = []
customers = []
orders = []
baked = False

products = [
    ("Strawberry Cake", "cakes", 25),
    ("Pink Cupcake", "cupcakes", 12),
    ("Strawberry Milkshake", "milkshakes", 18)
]

outfits = [
    (255, 140, 190),
    (170, 150, 255),
    (130, 210, 175),
    (255, 210, 110)
]

room_names = ["Flower Cafe", "Fairy Garden", "Bunny Bakery"]

mode = "cafe"
message = "Welcome to Fairy Bloom Cafe!"

def draw_text(text, x, y, color=DARK, selected_font=font):
    image = selected_font.render(str(text), True, color)
    screen.blit(image, (x, y))

def save_game():
    data = {
        "coins": coins,
        "level": level,
        "room": room,
        "outfit": fairy_outfit,
        "wings": fairy_wings,
        "inventory": inventory,
        "furniture": furniture
    }

    with open(SAVE_FILE, "w") as file:
        json.dump(data, file)

def load_game():
    global coins, level, room
    global fairy_outfit, fairy_wings, inventory, furniture

    if not os.path.exists(SAVE_FILE):
        return

    try:
        with open(SAVE_FILE, "r") as file:
            data = json.load(file)

        coins = data.get("coins", coins)
        level = data.get("level", level)
        room = data.get("room", room)
        fairy_outfit = data.get("outfit", fairy_outfit)
        fairy_wings = data.get("wings", fairy_wings)
        inventory.update(data.get("inventory", {}))
        furniture = data.get("furniture", [])

    except (ValueError, OSError):
        pass

def iso(x, y):
    return (
        WIDTH // 2 + (x-y)*55,
        340 + (x+y)*27
    )

def draw_diamond(x, y, color, width=110, height=55):
    points = [
        (x, y-height//2),
        (x+width//2, y),
        (x, y+height//2),
        (x-width//2, y)
    ]
    pygame.draw.polygon(screen, color, points)
    pygame.draw.polygon(screen, WHITE, points, 2)

def draw_room():
    screen.fill(PALE)

    # Isometric floor
    for x in range(-4, 5):
        for y in range(-3, 5):
            px, py = iso(x, y)
            color = (255, 215, 230) if (x+y)%2 else (255, 225, 237)
            draw_diamond(px, py, color)

    # Walls
    pygame.draw.polygon(
        screen, (220, 190, 230),
        [(225, 120), (500, 20), (775, 120), (500, 235)]
    )

    pygame.draw.polygon(
        screen, (190, 155, 205),
        [(225, 120), (500, 235), (500, 310), (225, 195)]
    )

    pygame.draw.polygon(
        screen, (205, 175, 220),
        [(500, 235), (775, 120), (775, 195), (500, 310)]
    )

    # Counter
    pygame.draw.polygon(
        screen, DARK,
        [(370, 375), (550, 315), (690, 375), (510, 440)]
    )
    pygame.draw.polygon(
        screen, PINK,
        [(370, 365), (550, 305), (690, 365), (510, 430)]
    )

    # Cake display
    pygame.draw.circle(screen, WHITE, (530, 350), 25)
    pygame.draw.circle(screen, PINK, (530, 345), 19)
    pygame.draw.circle(screen, GOLD, (530, 335), 7)

    # Furniture
    for item in furniture:
        x, y = item
        pygame.draw.circle(screen, PURPLE, (x, y), 22)

def draw_fairy():
    color = outfits[fairy_outfit % len(outfits)]

    x, y = 490, 245

    # Wings
    wing_color = (210, 220, 255)
    pygame.draw.ellipse(screen, wing_color, (x-35, y-5, 30, 55))
    pygame.draw.ellipse(screen, wing_color, (x+5, y-5, 30, 55))

    # Hair and head
    pygame.draw.circle(screen, BROWN, (x, y-30), 25)
    pygame.draw.circle(screen, (255, 220, 190), (x, y-27), 19)

    pygame.draw.circle(screen, DARK, (x-7, y-27), 2)
    pygame.draw.circle(screen, DARK, (x+7, y-27), 2)

    # Outfit
    pygame.draw.polygon(
        screen, color,
        [(x-17, y-7), (x+17, y-7),
         (x+25, y+43), (x-25, y+43)]
    )

    pygame.draw.circle(screen, GOLD, (x, y+5), 5)

def draw_customer(customer):
    x, y, kind = customer

    if kind == "bunny":
        pygame.draw.ellipse(screen, WHITE, (x-18, y-38, 12, 35))
        pygame.draw.ellipse(screen, WHITE, (x+6, y-38, 12, 35))
        color = WHITE
    else:
        pygame.draw.circle(screen, (255, 200, 200), (x, y-20), 22)
        pygame.draw.polygon(
            screen, DARK,
            [(x-18, y-30), (x-15, y-55), (x, y-35)]
        )
        pygame.draw.polygon(
            screen, DARK,
            [(x+18, y-30), (x+15, y-55), (x, y-35)]
        )
        color = (255, 220, 200)

    pygame.draw.circle(screen, color, (x, y-20), 18)
    pygame.draw.circle(screen, DARK, (x-6, y-20), 2)
    pygame.draw.circle(screen, DARK, (x+6, y-20), 2)
    pygame.draw.ellipse(screen, PURPLE, (x-18, y, 36, 35))

def spawn_customer():
    kind = random.choice(["bunny", "kitten"])
    customers.append([-80, random.randint(340, 460), kind])

def draw_interface():
    pygame.draw.rect(screen, WHITE, (10, 10, 330, 85), border_radius=18)
    draw_text(f"💗 Coins: {coins}", 25, 18)
    draw_text(f"🏡 Room: {room_names[min(room-1, 2)]}", 25, 49, DARK, small)

    pygame.draw.rect(screen, WHITE, (10, 570, 980, 115), border_radius=20)

    buttons = [
        ("CAFE", 25),
        ("BAKE", 145),
        ("INVENTORY", 265),
        ("DECORATE", 405),
        ("FAIRY", 565),
        ("ROOMS", 700),
        ("SAVE", 850)
    ]

    for label, x in buttons:
        pygame.draw.rect(
            screen, PINK,
            (x, 600, 105, 48),
            border_radius=12
        )
        draw_text(label, x+8, 611, DARK, small)

    draw_text(message, 360, 540, DARK, small)

def draw_inventory():
    screen.fill(PALE)
    draw_text("🎒 Fairy Inventory", 330, 45, DARK, big)

    for i, (item, amount) in enumerate(inventory.items()):
        draw_text(f"{item.title()}: {amount}", 300, 125+i*48)

def draw_baking():
    screen.fill(PALE)
    draw_text("🧁 Fairy Bakery", 330, 45, DARK, big)

    draw_text("1 - Bake strawberry cake", 280, 150)
    draw_text("2 - Bake pink cupcake", 280, 210)
    draw_text("3 - Make strawberry milkshake", 280, 270)
    draw_text("Each recipe needs ingredients!", 280, 350, DARK, small)

def draw_fairy_room():
    screen.fill(PALE)
    draw_text("🧚 Customize Your Fairy", 300, 45, DARK, big)

    draw_fairy()

    draw_text("Press 1-4 to change outfits", 330, 420)
    draw_text("Press W to change wings", 330, 460)

def bake(recipe):
    global message

    if recipe == 1:
        if inventory["strawberries"] >= 2 and inventory["flour"] >= 2:
            inventory["strawberries"] -= 2
            inventory["flour"] -= 2
            inventory["cakes"] += 1
            message = "A beautiful strawberry cake!"

        else:
            message = "Not enough ingredients!"

    elif recipe == 2:
        if inventory["flour"] >= 1 and inventory["sugar"] >= 1:
            inventory["flour"] -= 1
            inventory["sugar"] -= 1
            inventory["cupcakes"] += 1
            message = "A delicious cupcake!"

        else:
            message = "Not enough ingredients!"

    elif recipe == 3:
        if inventory["strawberries"] >= 1 and inventory["milk"] >= 1:
            inventory["strawberries"] -= 1
            inventory["milk"] -= 1
            inventory["milkshakes"] += 1
            message = "A pink strawberry milkshake!"

        else:
            message = "Not enough ingredients!"

def serve_customer():
    global coins, message

    if not customers:
        message = "Waiting for customers!"
        return

    if inventory["cakes"] > 0:
        inventory["cakes"] -= 1
    elif inventory["cupcakes"] > 0:
        inventory["cupcakes"] -= 1
    elif inventory["milkshakes"] > 0:
        inventory["milkshakes"] -= 1
    else:
        message = "Bake something first!"
        return

    coins += 20
    customers.pop(0)
    message = "Customer served! +20 coins!"

def click_button(pos):
    global mode, fairy_outfit, fairy_wings
    global room, coins, message

    x, y = pos

    if y > 590:
        if 20 < x < 130:
            mode = "cafe"
        elif 140 < x < 255:
            mode = "bake"
        elif 260 < x < 390:
            mode = "inventory"
        elif 400 < x < 550:
            mode = "decorate"
        elif 560 < x < 680:
            mode = "fairy"
        elif 690 < x < 820:
            mode = "rooms"
        elif 840 < x < 970:
            save_game()
            message = "Game saved! 💗"

    elif mode == "cafe":
        serve_customer()

    elif mode == "decorate":
        if coins >= 15:
            coins -= 15
            furniture.append((x, y))
            message = "New decoration placed!"

    elif mode == "rooms":
        if room < 3 and coins >= room * 100:
            coins -= room * 100
            room += 1
            message = "New room unlocked!"

async def main():
    global mode, fairy_outfit, fairy_wings, message

    load_game()

    running = True
    spawn_timer = 0

    while running:
        for event in pygame.event.get():

            if event.type == pygame.QUIT:
                save_game()
                running = False

            if event.type == pygame.MOUSEBUTTONDOWN:
                click_button(event.pos)

            if event.type == pygame.KEYDOWN:
                if mode == "bake":
                    if event.key == pygame.K_1:
                        bake(1)
                    elif event.key == pygame.K_2:
                        bake(2)
                    elif event.key == pygame.K_3:
                        bake(3)

                elif mode == "fairy":
                    if pygame.K_1 <= event.key <= pygame.K_4:
                        fairy_outfit = event.key - pygame.K_1
                    elif event.key == pygame.K_w:
                        fairy_wings = (fairy_wings + 1) % 4

        if mode == "cafe":
            spawn_timer += 1

            if spawn_timer > 240 and len(customers) < 3:
                spawn_customer()
                spawn_timer = 0

            for customer in customers:
                customer[0] += 1

                if customer[0] > 850:
                    customer[0] = 850

        if mode == "cafe":
            draw_room()
            draw_fairy()

            for customer in customers:
                draw_customer(customer)

        elif mode == "inventory":
            draw_inventory()

        elif mode == "bake":
            draw_baking()

        elif mode == "fairy":
            draw_fairy_room()

        elif mode == "decorate":
            draw_room()
            draw_text("Click the floor to place furniture (15 coins)", 240, 80)

        elif mode == "rooms":
            screen.fill(PALE)
            draw_text("🏡 Unlock New Rooms", 300, 45, DARK, big)

            for i, name in enumerate(room_names):
                draw_text(
                    f"{i+1}. {name} - {i*100} coins",
                    280, 160+i*65
                )

        draw_interface()
        pygame.display.flip()
        clock.tick(60)
        await asyncio.sleep(0)

    pygame.quit()

asyncio.run(main())
