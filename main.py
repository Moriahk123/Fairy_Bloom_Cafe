
import pygame
import random
import math
import asyncio

pygame.init()

WIDTH, HEIGHT = 900, 600
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Fairy Bloom Cafe")

clock = pygame.time.Clock()

# COLORS
PINK = (255, 190, 215)
LIGHT_PINK = (255, 225, 237)
DARK_PINK = (220, 120, 165)
LAVENDER = (220, 205, 255)
CREAM = (255, 248, 225)
WHITE = (255, 255, 255)
BROWN = (135, 91, 76)
GOLD = (255, 215, 100)
GREEN = (170, 220, 175)
BLUE = (190, 230, 255)
PURPLE = (175, 140, 220)

font = pygame.font.SysFont("comicsansms", 22)
small = pygame.font.SysFont("comicsansms", 17)
big = pygame.font.SysFont("comicsansms", 34, bold=True)

# GAME DATA
coins = 30
served = 0
screen_name = "cafe"

products = [
    "Strawberry Cake",
    "Vanilla Cupcake",
    "Strawberry Milkshake",
    "Pink Cupcake"
]

product_prices = {
    "Strawberry Cake": 10,
    "Vanilla Cupcake": 8,
    "Strawberry Milkshake": 12,
    "Pink Cupcake": 8
}

selected_product = None

customer_types = ["Bunny", "Kitten"]
customer = random.choice(customer_types)
order = random.choice(products)

message = "Welcome to Fairy Bloom Cafe!"

# CUSTOMIZABLE FAIRY
hair_colors = [BROWN, (255, 180, 100), (180, 120, 200), (80, 60, 100)]
outfit_colors = [PINK, LAVENDER, GREEN, BLUE]
wing_colors = [BLUE, LAVENDER, (255, 220, 235), GREEN]

hair_index = 0
outfit_index = 0
wing_index = 0

# CAFE DECORATIONS
flowers = 0
decorations = []
shop_level = 1

sparkles = []

for i in range(45):
    sparkles.append([
        random.randint(0, WIDTH),
        random.randint(0, HEIGHT),
        random.randint(1, 3)
    ])


# DRAWING HELPERS
def draw_text(text, x, y, color=DARK_PINK, use_font=font):
    image = use_font.render(str(text), True, color)
    screen.blit(image, (x, y))


def draw_button(rect, text, color=DARK_PINK):
    pygame.draw.rect(screen, color, rect, border_radius=15)
    pygame.draw.rect(screen, WHITE, rect, 2, border_radius=15)

    image = small.render(text, True, WHITE)
    screen.blit(
        image,
        image.get_rect(center=rect.center)
    )


def draw_flower(x, y, size, color=PINK):
    for angle in range(0, 360, 72):
        rad = math.radians(angle)

        px = x + math.cos(rad) * size
        py = y + math.sin(rad) * size

        pygame.draw.circle(
            screen, color,
            (int(px), int(py)), size // 2
        )

    pygame.draw.circle(screen, GOLD, (x, y), size // 2)


def draw_sparkles():
    for sparkle in sparkles:
        x, y, size = sparkle

        pygame.draw.circle(
            screen, WHITE,
            (int(x), int(y)), size
        )

        sparkle[1] -= 0.5

        if sparkle[1] < 0:
            sparkle[1] = HEIGHT
            sparkle[0] = random.randint(0, WIDTH)


def draw_background():
    screen.fill(LIGHT_PINK)

    pygame.draw.rect(
        screen, LAVENDER,
        (0, 0, WIDTH, 85)
    )

    pygame.draw.rect(
        screen, CREAM,
        (0, 470, WIDTH, 130)
    )

    draw_sparkles()

    draw_text(
        "FAIRY BLOOM CAFE",
        275, 15, DARK_PINK, big
    )

    pygame.draw.rect(
        screen, WHITE,
        (20, 92, 170, 40),
        border_radius=12
    )

    draw_text(f"Coins: {coins}", 35, 99, DARK_PINK)

    pygame.draw.rect(
        screen, WHITE,
        (710, 92, 170, 40),
        border_radius=12
    )

    draw_text(f"Served: {served}", 725, 99, DARK_PINK)


def draw_nav():
    buttons = [
        (pygame.Rect(15, 535, 155, 45), "Cafe"),
        (pygame.Rect(185, 535, 155, 45), "Fairy"),
        (pygame.Rect(355, 535, 155, 45), "Flowers"),
        (pygame.Rect(525, 535, 155, 45), "Shop"),
        (pygame.Rect(695, 535, 190, 45), "Menu")
    ]

    for rect, name in buttons:
        color = DARK_PINK if screen_name == name.lower() else PURPLE
        draw_button(rect, name, color)


# CUSTOMER DRAWING
def draw_customer():
    x, y = 680, 280

    if customer == "Bunny":
        # Bunny ears
        pygame.draw.ellipse(
            screen, WHITE, (x - 35, y - 105, 28, 75)
        )
        pygame.draw.ellipse(
            screen, PINK, (x - 29, y - 95, 15, 55)
        )

        pygame.draw.ellipse(
            screen, WHITE, (x + 8, y - 105, 28, 75)
        )
        pygame.draw.ellipse(
            screen, PINK, (x + 14, y - 95, 15, 55)
        )

    else:
        # Kitten ears
        pygame.draw.polygon(
            screen, WHITE,
            [(x - 40, y - 30), (x - 35, y - 105),
             (x + 5, y - 45)]
        )

        pygame.draw.polygon(
            screen, WHITE,
            [(x + 5, y - 45), (x + 45, y - 105),
             (x + 40, y - 30)]
        )

        pygame.draw.polygon(
            screen, PINK,
            [(x - 32, y - 48), (x - 32, y - 88),
             (x - 5, y - 48)]
        )

        pygame.draw.polygon(
            screen, PINK,
            [(x + 12, y - 48), (x + 38, y - 88),
             (x + 34, y - 48)]
        )

    # Head and body
    pygame.draw.ellipse(
        screen, LAVENDER,
        (x - 48, y + 15, 96, 115)
    )

    pygame.draw.circle(
        screen, WHITE, (x, y), 45
    )

    # Eyes
    pygame.draw.circle(screen, BROWN, (x - 15, y - 3), 4)
    pygame.draw.circle(screen, BROWN, (x + 15, y - 3), 4)

    # Nose
    pygame.draw.circle(screen, PINK, (x, y + 12), 6)

    draw_flower(x + 32, y - 32, 10)


# FAIRY DRAWING
def draw_fairy():
    x, y = 450, 300

    hair = hair_colors[hair_index]
    outfit = outfit_colors[outfit_index]
    wings = wing_colors[wing_index]

    # Wings
    pygame.draw.ellipse(
        screen, wings,
        (x - 95, y - 40, 85, 115)
    )

    pygame.draw.ellipse(
        screen, wings,
        (x + 10, y - 40, 85, 115)
    )

    # Body and dress
    pygame.draw.polygon(
        screen, outfit,
        [(x - 25, y + 10),
         (x + 25, y + 10),
         (x + 55, y + 100),
         (x - 55, y + 100)]
    )

    # Face
    pygame.draw.circle(
        screen, (255, 220, 190),
        (x, y - 35), 35
    )

    # Hair
    pygame.draw.circle(
        screen, hair,
        (x, y - 55), 36
    )

    pygame.draw.rect(
        screen, (255, 220, 190),
        (x - 28, y - 40, 56, 35)
    )

    pygame.draw.circle(screen, hair, (x - 25, y - 45), 15)
    pygame.draw.circle(screen, hair, (x + 25, y - 45), 15)

    # Eyes
    pygame.draw.circle(screen, BROWN, (x - 12, y - 32), 3)
    pygame.draw.circle(screen, BROWN, (x + 12, y - 32), 3)

    # Smile
    pygame.draw.arc(
        screen, DARK_PINK,
        (x - 10, y - 25, 20, 15),
        0, math.pi, 2
    )

    draw_flower(x + 27, y - 62, 12)


# CAFE
def draw_cafe():
    draw_background()

    # Counter
    pygame.draw.rect(
        screen, DARK_PINK,
        (200, 370, 680, 90),
        border_radius=18
    )

    pygame.draw.rect(
        screen, PINK,
        (185, 355, 710, 30),
        border_radius=12
    )

    # Cake
    pygame.draw.rect(
        screen, WHITE,
        (260, 305, 75, 45),
        border_radius=8
    )

    pygame.draw.rect(
        screen, DARK_PINK,
        (260, 328, 75, 22)
    )

    pygame.draw.circle(
        screen, PINK, (297, 300), 12
    )

    # Milkshake
    pygame.draw.polygon(
        screen, PINK,
        [(365, 305), (425, 305),
         (415, 355), (375, 355)]
    )

    pygame.draw.line(
        screen, WHITE,
        (395, 290), (405, 335), 5
    )

    # Cupcake
    pygame.draw.rect(
        screen, LAVENDER,
        (465, 325, 50, 30),
        border_radius=8
    )

    pygame.draw.circle(
        screen, WHITE, (490, 315), 23
    )

    draw_customer()

    # Order card
    pygame.draw.rect(
        screen, WHITE,
        (560, 145, 315, 65),
        border_radius=15
    )

    draw_text(
        customer + " wants:",
        575, 151, PURPLE, small
    )

    draw_text(
        order,
        575, 175, DARK_PINK, small
    )

    # Food selection
    draw_text("Choose an item to prepare:", 25, 155)

    food_buttons = [
        (pygame.Rect(20, 205, 225, 48), "Strawberry Cake"),
        (pygame.Rect(20, 265, 225, 48), "Vanilla Cupcake"),
        (pygame.Rect(20, 325, 225, 48), "Strawberry Milkshake"),
        (pygame.Rect(20, 385, 225, 48), "Pink Cupcake")
    ]

    for rect, name in food_buttons:
        color = PURPLE if selected_product == name else DARK_PINK
        draw_button(rect, name, color)

    if selected_product:
        draw_text(
            "Prepared: " + selected_product,
            265, 485, PURPLE, small
        )

    draw_button(
        pygame.Rect(560, 420, 280, 55),
        "SERVE CUSTOMER!",
        GREEN
    )


# FAIRY CUSTOMIZATION
def draw_fairy_screen():
    draw_background()

    draw_text("Customize Your Fairy!", 280, 130, PURPLE, big)

    draw_fairy()

    draw_button(
        pygame.Rect(45, 425, 245, 55),
        "Change Hair"
    )

    draw_button(
        pygame.Rect(325, 425, 245, 55),
        "Change Outfit"
    )

    draw_button(
        pygame.Rect(605, 425, 245, 55),
        "Change Wings"
    )

    draw_text(
        "Create your magical look!",
        325, 495, PURPLE, small
    )


# FLOWER SHOP
def draw_flowers():
    draw_background()

    draw_text("Magical Flower Shop", 280, 130, PURPLE, big)

    draw_text(
        "Buy flowers to decorate your cafe!",
        270, 180, DARK_PINK
    )

    flower_colors = [PINK, PURPLE, GOLD, GREEN]

    for i, color in enumerate(flower_colors):
        x = 170 + i * 180

        draw_flower(x, 300, 35, color)

        pygame.draw.rect(
            screen, GREEN,
            (x - 7, 325, 14, 60),
            border_radius=5
        )

    draw_text(
        f"Flowers owned: {flowers}",
        350, 390, PURPLE
    )

    draw_button(
        pygame.Rect(300, 430, 300, 55),
        "Buy Flower - 10 Coins"
    )

    # Decorations in cafe
    for i in range(flowers):
        x = 250 + (i % 6) * 75
        y = 480 - (i // 6) * 35
        draw_flower(x, y, 12)


# CAFE SHOP
def draw_shop():
    draw_background()

    draw_text("Fairy Cafe Shop", 310, 130, PURPLE, big)

    draw_text(
        "Upgrade your magical cafe!",
        310, 185, DARK_PINK
    )

    draw_text(
        f"Cafe level: {shop_level}",
        360, 245, PURPLE
    )

    pygame.draw.rect(
        screen, WHITE,
        (250, 290, 400, 95),
        border_radius=20
    )

    draw_text(
        "Better cafe = bigger rewards!",
        295, 305, DARK_PINK
    )

    draw_text(
        "Upgrade price: " + str(shop_level * 30),
        340, 345, PURPLE
    )

    draw_button(
        pygame.Rect(300, 420, 300, 55),
        "UPGRADE CAFE"
    )


# MENU
def draw_menu():
    draw_background()

    draw_text("Fairy Bloom Menu", 300, 125, PURPLE, big)

    menu_items = [
        ("Strawberry Cake", 10),
        ("Vanilla Cupcake", 8),
        ("Strawberry Milkshake", 12),
        ("Pink Cupcake", 8)
    ]

    for i, (name, price) in enumerate(menu_items):
        y = 210 + i * 60

        pygame.draw.rect(
            screen, WHITE,
            (190, y, 520, 48),
            border_radius=12
        )

        draw_text(
            name,
            215, y + 10, DARK_PINK
        )

        draw_text(
            str(price) + " coins",
            570, y + 10, PURPLE
        )

    draw_text(
        "Serve customers to earn coins!",
        290, 475, PURPLE
    )


# CUSTOMER SYSTEM
def new_customer():
    global customer, order, selected_product, message

    customer = random.choice(customer_types)
    order = random.choice(products)
    selected_product = None

    message = customer + " has arrived!"


# MAIN GAME
async def main():
    global coins, served, screen_name
    global hair_index, outfit_index, wing_index
    global flowers, shop_level
    global selected_product, message

    running = True

    while running:

        for event in pygame.event.get():

            if event.type == pygame.QUIT:
                running = False

            if event.type == pygame.MOUSEBUTTONDOWN:

                pos = event.pos

                # NAVIGATION
                if pygame.Rect(15, 535, 155, 45).collidepoint(pos):
                    screen_name = "cafe"

                elif pygame.Rect(185, 535, 155, 45).collidepoint(pos):
                    screen_name = "fairy"

                elif pygame.Rect(355, 535, 155, 45).collidepoint(pos):
                    screen_name = "flowers"

                elif pygame.Rect(525, 535, 155, 45).collidepoint(pos):
                    screen_name = "shop"

                elif pygame.Rect(695, 535, 190, 45).collidepoint(pos):
                    screen_name = "menu"

                # CAFE ACTIONS
                elif screen_name == "cafe":

                    food_buttons = [
                        (pygame.Rect(20, 205, 225, 48), "Strawberry Cake"),
                        (pygame.Rect(20, 265, 225, 48), "Vanilla Cupcake"),
                        (pygame.Rect(20, 325, 225, 48), "Strawberry Milkshake"),
                        (pygame.Rect(20, 385, 225, 48), "Pink Cupcake")
                    ]

                    for rect, name in food_buttons:
                        if rect.collidepoint(pos):
                            selected_product = name
                            message = name + " prepared!"

                    if pygame.Rect(560, 420, 280, 55).collidepoint(pos):

                        if selected_product is None:
                            message = "Choose food first!"

                        elif selected_product == order:
                            reward = product_prices[order] + shop_level * 2
                            coins += reward
                            served += 1

                            message = "YAY! You earned " + str(reward) + " coins!"

                            new_customer()

                        else:
                            message = "Oops! That isn't their order!"

                # FAIRY CUSTOMIZATION
                elif screen_name == "fairy":

                    if pygame.Rect(45, 425, 245, 55).collidepoint(pos):
                        hair_index = (hair_index + 1) % len(hair_colors)

                    elif pygame.Rect(325, 425, 245, 55).collidepoint(pos):
                        outfit_index = (outfit_index + 1) % len(outfit_colors)

                    elif pygame.Rect(605, 425, 245, 55).collidepoint(pos):
                        wing_index = (wing_index + 1) % len(wing_colors)

                # FLOWER SHOP
                elif screen_name == "flowers":

                    if pygame.Rect(300, 430, 300, 55).collidepoint(pos):

                        if coins >= 10:
                            coins -= 10
                            flowers += 1
                            message = "You bought a flower!"
                        else:
                            message = "Not enough coins!"

                # CAFE UPGRADES
                elif screen_name == "shop":

                    if pygame.Rect(300, 420, 300, 55).collidepoint(pos):

                        price = shop_level * 30

                        if coins >= price:
                            coins -= price
                            shop_level += 1
                            message = "Cafe upgraded!"
                        else:
                            message = "You need more coins!"

        # DRAW SCREENS
        if screen_name == "cafe":
            draw_cafe()

        elif screen_name == "fairy":
            draw_fairy_screen()

        elif screen_name == "flowers":
            draw_flowers()

        elif screen_name == "shop":
            draw_shop()

        elif screen_name == "menu":
            draw_menu()

        draw_nav()

        pygame.display.flip()

        clock.tick(60)
        await asyncio.sleep(0)

    pygame.quit()


asyncio.run(main())
