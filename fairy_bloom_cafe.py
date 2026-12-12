import pygame
import random
import math

pygame.init()

WIDTH, HEIGHT = 900, 600
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("Fairy Bloom Cafe 🌸")

clock = pygame.time.Clock()

PINK = (255, 190, 215)
LIGHT_PINK = (255, 225, 237)
DARK_PINK = (220, 120, 165)
LAVENDER = (220, 205, 255)
CREAM = (255, 248, 225)
WHITE = (255, 255, 255)
BROWN = (135, 91, 76)
GOLD = (255, 215, 100)

font = pygame.font.SysFont("comicsansms", 25)
big_font = pygame.font.SysFont("comicsansms", 38, bold=True)
small_font = pygame.font.SysFont("comicsansms", 19)

coins = 0
served = False
message = "A customer wants strawberry cake!"

sparkles = []

for i in range(45):
    sparkles.append([
        random.randint(0, WIDTH),
        random.randint(0, HEIGHT),
        random.randint(1, 3)
    ])

def draw_text(text, font, color, x, y):
    image = font.render(text, True, color)
    screen.blit(image, (x, y))

def draw_flower(x, y, size):
    for angle in range(0, 360, 72):
        rad = math.radians(angle)
        px = x + math.cos(rad) * size
        py = y + math.sin(rad) * size
        pygame.draw.circle(
            screen, PINK,
            (int(px), int(py)), size // 2
        )

    pygame.draw.circle(screen, GOLD, (x, y), size // 2)

def draw_sparkles():
    for sparkle in sparkles:
        x, y, size = sparkle
        pygame.draw.circle(
            screen, WHITE, (int(x), int(y)), size
        )
        sparkle[1] -= 0.5

        if sparkle[1] < 0:
            sparkle[1] = HEIGHT
            sparkle[0] = random.randint(0, WIDTH)

def draw_cafe():
    screen.fill(LIGHT_PINK)

    pygame.draw.rect(screen, CREAM, (0, 400, WIDTH, 200))
    pygame.draw.rect(screen, LAVENDER, (0, 0, WIDTH, 110))

    pygame.draw.rect(
        screen, WHITE, (275, 20, 350, 65),
        border_radius=20
    )

    draw_text("Fairy Bloom Cafe", big_font, DARK_PINK, 310, 28)

    pygame.draw.rect(
        screen, WHITE, (35, 140, 190, 190),
        border_radius=20
    )

    pygame.draw.rect(
        screen, (190, 230, 255), (45, 150, 170, 170),
        border_radius=15
    )

    pygame.draw.line(screen, WHITE, (130, 150), (130, 320), 7)
    pygame.draw.line(screen, WHITE, (45, 235), (215, 235), 7)

    pygame.draw.rect(
        screen, DARK_PINK, (275, 355, 575, 125),
        border_radius=20
    )

    pygame.draw.rect(
        screen, PINK, (260, 345, 600, 35),
        border_radius=12
    )

    # Cupcake
    pygame.draw.rect(
        screen, PINK, (350, 295, 48, 48),
        border_radius=8
    )
    pygame.draw.circle(screen, WHITE, (374, 290), 25)

    # Strawberry cake
    pygame.draw.rect(
        screen, WHITE, (450, 300, 95, 45),
        border_radius=8
    )
    pygame.draw.rect(screen, DARK_PINK, (450, 320, 95, 25))
    pygame.draw.circle(screen, PINK, (498, 295), 12)

    draw_flower(75, 390, 25)
    draw_flower(190, 390, 25)
    draw_flower(800, 330, 25)

def draw_customer():
    pygame.draw.ellipse(
        screen, LAVENDER, (650, 220, 100, 125)
    )

    pygame.draw.circle(
        screen, (255, 220, 190), (700, 190), 45
    )

    pygame.draw.circle(screen, BROWN, (700, 160), 45)

    pygame.draw.circle(
        screen, (255, 220, 190), (700, 190), 36
    )

    pygame.draw.circle(screen, BROWN, (687, 190), 4)
    pygame.draw.circle(screen, BROWN, (713, 190), 4)

    pygame.draw.arc(
        screen, DARK_PINK, (688, 193, 25, 20),
        math.pi, 2 * math.pi, 3
    )

    draw_flower(725, 160, 12)

serve_button = pygame.Rect(325, 510, 250, 60)

def draw_button():
    pygame.draw.rect(
        screen, DARK_PINK, serve_button,
        border_radius=20
    )

    draw_text("Serve Cake!", font, WHITE, 375, 523)

running = True

while running:

    for event in pygame.event.get():

        if event.type == pygame.QUIT:
            running = False

        if event.type == pygame.MOUSEBUTTONDOWN:

            if serve_button.collidepoint(event.pos):

                if not served:
                    coins += 10
                    served = True
                    message = "Yay! Customer is happy!"

    draw_cafe()
    draw_customer()
    draw_sparkles()

    draw_text(
        f"Coins: {coins}", font, DARK_PINK, 25, 120
    )

    pygame.draw.rect(
        screen, WHITE, (550, 90, 320, 55),
        border_radius=15
    )

    draw_text(message, small_font, DARK_PINK, 565, 105)

    if not served:
        draw_button()
    else:
        draw_text(
            "Order completed!", font, DARK_PINK, 335, 525
        )

    pygame.display.flip()
    clock.tick(60)

pygame.quit()
