from __future__ import annotations

from pathlib import Path
from typing import Iterable, Sequence

from pypdf import PdfReader, PdfWriter
from reportlab.lib.colors import Color
from reportlab.lib.pagesizes import LETTER, landscape
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen.canvas import Canvas


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "output" / "pdf"

PAGE_W, PAGE_H = LETTER
LAND_W, LAND_H = landscape(LETTER)

INK = Color(0.06, 0.06, 0.06)
DARK = Color(0.22, 0.22, 0.22)
MID = Color(0.48, 0.48, 0.48)
LIGHT = Color(0.78, 0.78, 0.78)
PALE = Color(0.94, 0.94, 0.94)
WHITE = Color(1, 1, 1)


CAVALIER_ROWS = [
    "TBCOTOOT",
    "RRTOCUEN",
    "EETAOREN",
    "PTBIEOEP",
    "ILFTMUCT",
    "MGAIRIOC",
    "PPZUTVAS",
    "AOHEREOR",
]
CAVALIER_WORDS = [
    "LICORNE",
    "MOUFETTE",
    "PROUT",
    "CROTTE",
    "MORVE",
    "PATATE",
    "PUTOIS",
    "PIRATE",
    "GAZ",
    "BOBO",
]


PIGPEN_PUZZLES = [
    {"rows": [[4], [1], [1], [1], [4]], "columns": [[3], [1, 1], [1, 1], [1, 1], [1, 1]]},
    {"rows": [[1, 1], [1, 1], [5], [1, 1], [1, 1]], "columns": [[5], [1], [1], [1], [5]]},
    {"rows": [[5], [1], [1], [1], [5]], "columns": [[1, 1], [1, 1], [5], [1, 1], [1, 1]]},
    {"rows": [[5], [1], [4], [1], [1]], "columns": [[5], [1, 1], [1, 1], [1, 1], [1]]},
    {"rows": [[5], [1], [3], [1], [1]], "columns": [[5], [1, 1], [1, 1], [1], [1]]},
    {"rows": [[3], [2, 2], [1, 1], [2, 2], [3]], "columns": [[3], [2, 2], [1, 1], [2, 2], [3]]},
    {"rows": [[1, 1], [2, 1], [1, 1, 1], [1, 2], [1, 1]], "columns": [[5], [1], [1], [1], [5]]},
]


SUDOKU_GIVENS = [
    1, 4, 0, 6, 9, 0, 7, 0, 0,
    5, 7, 3, 1, 4, 2, 0, 8, 0,
    6, 0, 0, 5, 0, 0, 4, 2, 1,
    8, 5, 7, 3, 0, 4, 0, 9, 0,
    2, 6, 0, 0, 5, 7, 1, 0, 0,
    3, 1, 0, 2, 0, 9, 5, 0, 0,
    9, 0, 5, 0, 3, 0, 0, 0, 4,
    7, 3, 1, 0, 0, 6, 8, 0, 0,
    4, 2, 0, 0, 0, 0, 0, 0, 7,
]
FLAG_DIGITS = [(3, 6), (6, 8), (1, 4), (3, 8), (1, 3), (5, 6), (7, 9), (5, 9), (7, 8)]

SEMAPHORE_SIGNALS = [
    ("A", "down", "low"),
    ("B", "down", "out"),
    ("C", "down", "high"),
    ("D", "down", "up"),
    ("E", "high", "down"),
    ("F", "out", "down"),
    ("G", "low", "down"),
    ("H", "across-low", "out"),
    ("I", "across-low", "high"),
    ("J", "out", "up"),
    ("K", "up", "low"),
    ("L", "high", "low"),
    ("M", "out", "low"),
    ("N", "low", "low"),
    ("O", "across-high", "out"),
    ("P", "up", "out"),
    ("Q", "high", "out"),
    ("R", "out", "out"),
    ("S", "low", "out"),
    ("T", "up", "high"),
    ("U", "high", "high"),
    ("V", "low", "up"),
    ("W", "out", "across-high"),
    ("X", "low", "across-high"),
    ("Y", "out", "high"),
    ("Z", "out", "across-low"),
]


ZEBRA_CATEGORIES = {
    "name": ("Nom", ["Nina", "Milo", "Zoé", "Léo"]),
    "food": ("Nourriture", ["Tacos", "Crêpes", "Macaroni", "Poutine"]),
    "dish": ("Vaisselle", ["Bol", "Passoire", "Seau de plage", "Assiette"]),
    "drink": ("Breuvage", ["Lait au chocolat", "Eau pétillante", "Limonade", "Jus de pomme"]),
}
ZEBRA_COLUMNS = ["food", "dish", "drink"]
ZEBRA_BLOCKS = {
    ("name", "food"): ["GNLP", "MPTO", "EFVH", "AEDF"],
    ("name", "dish"): ["AVEI", "NTDM", "UNGC", "TPLD"],
    ("name", "drink"): ["SPFM", "HSUG", "GERO", "ELVS"],
    ("drink", "food"): ["LSRG", "VPHC", "RAPD", "ECOL"],
    ("drink", "dish"): ["TFGE", "SOAG", "ENID", "VMNC"],
    ("dish", "food"): ["ANHS", "MUNI", "CIEO", "REAT"],
}
ZEBRA_CLUES = [
    "Milo a mangé dans la passoire.",
    "La poutine a été servie dans la passoire.",
    "Zoé a mangé des tacos.",
    "Le macaroni a été servi dans le seau de plage.",
    "Nina n'a pas mangé de crêpes.",
    "Léo n'a pas mangé dans l'assiette.",
    "La personne qui a mangé les tacos a bu de la limonade.",
    "La personne qui a mangé dans le seau de plage a bu du jus de pomme.",
    "Milo n'a pas bu de lait au chocolat.",
]


def draw_wrapped(
    canvas: Canvas,
    text: str,
    x: float,
    top: float,
    width: float,
    font: str = "Helvetica",
    size: float = 9,
    leading: float | None = None,
    color: Color = INK,
    align: str = "left",
) -> float:
    leading = leading or size * 1.3
    canvas.setFont(font, size)
    canvas.setFillColor(color)
    lines = simpleSplit(text, font, size, width) or [""]
    y = top
    for line in lines:
        if align == "center":
            line_x = x + (width - stringWidth(line, font, size)) / 2
        elif align == "right":
            line_x = x + width - stringWidth(line, font, size)
        else:
            line_x = x
        canvas.drawString(line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: Canvas, title: str, subtitle: str, width: float, height: float) -> float:
    margin = 30
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 7.5)
    canvas.drawString(margin, height - 27, "LE JOUR DE L'AI - ENIGMES JUNIOR - VERSION IMPRIMABLE")
    canvas.setFont("Helvetica", 8.5)
    canvas.drawRightString(width - margin, height - 27, "NOIR ET BLANC")
    canvas.setFont("Helvetica-Bold", 23)
    canvas.drawString(margin, height - 56, title)
    canvas.setFont("Helvetica", 9.5)
    canvas.drawString(margin, height - 72, subtitle)
    canvas.setFont("Helvetica", 8.5)
    canvas.drawRightString(width - margin, height - 56, "Nom : __________________________")
    canvas.line(margin, height - 84, width - margin, height - 84)
    return height - 104


def draw_footer(canvas: Canvas, width: float, page_label: str) -> None:
    margin = 30
    canvas.setStrokeColor(LIGHT)
    canvas.line(margin, 27, width - margin, 27)
    canvas.setFillColor(DARK)
    canvas.setFont("Helvetica", 7.5)
    canvas.drawString(margin, 14, "LE JOUR DE L'AI - ENIGMES JUNIOR")
    canvas.drawRightString(width - margin, 14, page_label)


def draw_instruction_box(
    canvas: Canvas,
    paragraphs: Sequence[str],
    x: float,
    top: float,
    width: float,
    size: float = 9,
    leading: float = 12,
) -> float:
    padding = 10
    line_count = 0
    for paragraph in paragraphs:
        line_count += max(1, len(simpleSplit(paragraph, "Helvetica", size, width - 2 * padding)))
    height = padding * 2 + line_count * leading + (len(paragraphs) - 1) * 5
    canvas.setFillColor(PALE)
    canvas.setStrokeColor(DARK)
    canvas.setLineWidth(0.8)
    canvas.rect(x, top - height, width, height, fill=1, stroke=1)
    y = top - padding - size
    for index, paragraph in enumerate(paragraphs):
        y = draw_wrapped(canvas, paragraph, x + padding, y, width - 2 * padding, size=size, leading=leading)
        if index < len(paragraphs) - 1:
            y -= 5
    return top - height


def draw_answer_boxes(canvas: Canvas, label: str, count: int, x: float, y: float, box_size: float = 22) -> None:
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 10)
    canvas.drawString(x, y + 6, label)
    start = x + stringWidth(label, "Helvetica-Bold", 10) + 12
    for index in range(count):
        canvas.setStrokeColor(INK)
        canvas.setLineWidth(1)
        canvas.rect(start + index * (box_size + 5), y, box_size, box_size, fill=0, stroke=1)


def create_cavalier(path: Path) -> None:
    canvas = Canvas(str(path), pagesize=LETTER)
    canvas.setTitle("Le cavalier fou - énigme junior imprimable")
    y = draw_header(canvas, "LE CAVALIER FOU", "Mots cachés - saute comme un cavalier aux échecs", PAGE_W, PAGE_H)
    y = draw_instruction_box(
        canvas,
        [
            "Retrouve les dix mots cachés en te déplaçant comme un cavalier aux échecs.",
            "Choisis la première lettre d'un mot. Le cavalier saute en L : deux cases dans une direction, puis une case sur le côté. Il peut sauter par-dessus les autres lettres et chaque case ne sert qu'une fois.",
        ],
        30,
        y,
        PAGE_W - 60,
        size=9,
        leading=12,
    ) - 22

    grid_x = 38
    grid_bottom = 213
    cell = 43
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawString(grid_x, grid_bottom + 8 * cell + 18, "GRILLE DES LETTRES")
    canvas.setLineWidth(1)
    for row, letters in enumerate(CAVALIER_ROWS):
        for column, letter in enumerate(letters):
            x = grid_x + column * cell
            cell_y = grid_bottom + (7 - row) * cell
            canvas.setFillColor(WHITE)
            canvas.setStrokeColor(INK)
            canvas.rect(x, cell_y, cell, cell, fill=1, stroke=1)
            canvas.setFillColor(INK)
            canvas.setFont("Courier-Bold", 18)
            canvas.drawCentredString(x + cell / 2, cell_y + 14, letter)

    list_x = grid_x + 8 * cell + 32
    list_top = grid_bottom + 8 * cell + 12
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawString(list_x, list_top, "10 MOTS À TROUVER")
    for column, words in enumerate((CAVALIER_WORDS[:5], CAVALIER_WORDS[5:])):
        x = list_x + column * 76
        for row, word in enumerate(words):
            y_word = list_top - 27 - row * 28
            canvas.setStrokeColor(INK)
            canvas.circle(x + 5, y_word + 3, 4, fill=0, stroke=1)
            canvas.setFillColor(INK)
            canvas.setFont("Helvetica", 9.5)
            canvas.drawString(x + 14, y_word, word)

    draw_answer_boxes(canvas, "Mot final (8 lettres)", 8, 38, 104, 23)
    draw_footer(canvas, PAGE_W, "Le cavalier fou")
    canvas.showPage()
    canvas.save()


def draw_nonogram(canvas: Canvas, puzzle: dict, number: int, x: float, top: float, cell: float = 26) -> None:
    grid_x = x + 52
    grid_top = top - 31
    grid_size = cell * 5
    box_width = grid_size + 66
    box_height = grid_size + 69
    canvas.setFillColor(WHITE)
    canvas.setStrokeColor(INK)
    canvas.setLineWidth(0.8)
    canvas.rect(x, top - box_height, box_width, box_height, fill=1, stroke=1)
    canvas.setFont("Helvetica-Bold", 10)
    canvas.setFillColor(INK)
    canvas.drawString(x + 8, top - 16, f"ENCLOS {number}")

    columns = puzzle["columns"]
    canvas.setFillColor(INK)
    for column, clues in enumerate(columns):
        center_x = grid_x + column * cell + cell / 2
        canvas.setFont("Helvetica-Bold", 8)
        for clue_index, clue in enumerate(clues):
            canvas.drawCentredString(center_x, grid_top + 6 + (len(clues) - clue_index - 1) * 9, str(clue))

    rows = puzzle["rows"]
    canvas.setFillColor(INK)
    for row, clues in enumerate(rows):
        row_y = grid_top - (row + 0.5) * cell - 3
        canvas.setFont("Helvetica-Bold", 8)
        canvas.drawRightString(grid_x - 7, row_y, " ".join(str(clue) for clue in clues))

    for row in range(5):
        for column in range(5):
            x_cell = grid_x + column * cell
            y_cell = grid_top - (row + 1) * cell
            canvas.setFillColor(WHITE)
            canvas.setStrokeColor(INK)
            canvas.rect(x_cell, y_cell, cell, cell, fill=1, stroke=1)


def create_pigpen(path: Path) -> None:
    canvas = Canvas(str(path), pagesize=LETTER)
    canvas.setTitle("C'est nono - énigme junior imprimable")
    y = draw_header(canvas, "C'EST NONO", "Sept nonogrammes à résoudre", PAGE_W, PAGE_H)
    bottom = draw_instruction_box(
        canvas,
        [
            "Les nombres au-dessus indiquent les cases à remplir dans chaque colonne. Ceux à gauche indiquent les cases à remplir dans chaque ligne.",
            "Chaque nombre représente un groupe de cases remplies qui se suivent. Quand il y a plusieurs nombres, les groupes sont séparés par au moins une case vide.",
            "Remplis les sept enclos, puis trouve le mot final.",
        ],
        30,
        y,
        PAGE_W - 60,
        size=8.6,
        leading=11,
    )
    top = bottom - 19
    draw_nonogram(canvas, PIGPEN_PUZZLES[0], 1, 42, top)
    draw_nonogram(canvas, PIGPEN_PUZZLES[1], 2, 318, top)
    second_top = top - 216
    draw_nonogram(canvas, PIGPEN_PUZZLES[2], 3, 42, second_top)
    draw_nonogram(canvas, PIGPEN_PUZZLES[3], 4, 318, second_top)
    draw_footer(canvas, PAGE_W, "C'est nono - page 1 / 2")
    canvas.showPage()

    y = draw_header(canvas, "C'EST NONO", "Suite des nonogrammes", PAGE_W, PAGE_H)
    draw_nonogram(canvas, PIGPEN_PUZZLES[4], 5, 42, y - 13)
    draw_nonogram(canvas, PIGPEN_PUZZLES[5], 6, 318, y - 13)
    draw_nonogram(canvas, PIGPEN_PUZZLES[6], 7, 42, y - 236)
    draw_answer_boxes(canvas, "Mot final (7 lettres)", 7, 42, 127, 24)
    canvas.setFillColor(DARK)
    canvas.setFont("Helvetica", 9)
    canvas.drawString(42, 91, "Notes :")
    canvas.line(80, 94, PAGE_W - 42, 94)
    canvas.line(42, 73, PAGE_W - 42, 73)
    draw_footer(canvas, PAGE_W, "C'est nono - page 2 / 2")
    canvas.showPage()
    canvas.save()


def draw_sudoku_grid(canvas: Canvas, x: float, y: float, cell: float = 36) -> None:
    canvas.setStrokeColor(INK)
    canvas.setFillColor(WHITE)
    canvas.setLineWidth(0.65)
    canvas.rect(x, y, cell * 9, cell * 9, fill=1, stroke=1)
    for row in range(9):
        for column in range(9):
            value = SUDOKU_GIVENS[row * 9 + column]
            cell_x = x + column * cell
            cell_y = y + (8 - row) * cell
            if value:
                canvas.setFillColor(PALE)
                canvas.rect(cell_x, cell_y, cell, cell, fill=1, stroke=0)
            canvas.setStrokeColor(INK)
            canvas.setLineWidth(0.5)
            canvas.rect(cell_x, cell_y, cell, cell, fill=0, stroke=1)
            if value:
                canvas.setFillColor(INK)
                canvas.setFont("Courier-Bold", 15)
                canvas.drawCentredString(cell_x + cell / 2, cell_y + 11, str(value))
    for index in (3, 6):
        canvas.setLineWidth(1.6)
        canvas.line(x + index * cell, y, x + index * cell, y + 9 * cell)
        canvas.line(x, y + index * cell, x + 9 * cell, y + index * cell)
    canvas.setLineWidth(1.6)
    canvas.rect(x, y, cell * 9, cell * 9, fill=0, stroke=1)


def draw_semaphore_pose(canvas: Canvas, center_x: float, center_y: float, left: str, right: str, scale: float = 0.75) -> None:
    direction = {
        "up": (0, 27),
        "high": (-18, 18),
        "out": (-28, 0),
        "low": (-18, -18),
        "down": (0, -27),
        "across-high": (18, 18),
        "across-low": (18, -18),
    }

    def point(side: str, position: str) -> tuple[float, float]:
        dx, dy = direction[position]
        if side == "right":
            dx = -dx
        return center_x + dx * scale, center_y + dy * scale

    canvas.setStrokeColor(INK)
    canvas.setFillColor(WHITE)
    canvas.setLineWidth(1.2)
    canvas.circle(center_x, center_y + 19 * scale, 4.5 * scale, fill=1, stroke=1)
    canvas.setLineWidth(3 * scale)
    canvas.line(center_x, center_y + 13 * scale, center_x, center_y - 12 * scale)
    for side, position, shoulder_x in (
        ("left", left, center_x - 2 * scale),
        ("right", right, center_x + 2 * scale),
    ):
        end_x, end_y = point(side, position)
        shoulder_y = center_y + 8 * scale
        canvas.setLineWidth(1.8 * scale)
        canvas.line(shoulder_x, shoulder_y, end_x, end_y)
        flag_size = 6 * scale
        canvas.setFillColor(INK)
        canvas.setStrokeColor(INK)
        canvas.saveState()
        canvas.translate(end_x, end_y)
        canvas.rotate(20 if end_x >= shoulder_x else -20)
        canvas.wedge(-flag_size, -flag_size, flag_size, flag_size, 0, 180, stroke=1, fill=0)
        canvas.restoreState()


def create_sudoku(path: Path) -> None:
    canvas = Canvas(str(path), pagesize=LETTER)
    canvas.setTitle("Sudoquoi? - énigme junior imprimable")
    y = draw_header(canvas, "SUDOQUOI?", "Sudoku et alphabet sémaphore", PAGE_W, PAGE_H)
    bottom = draw_instruction_box(
        canvas,
        [
            "Remplis les cases vides avec les chiffres de 1 à 9. Chaque ligne, chaque colonne et chaque bloc de 3 x 3 doit contenir les chiffres de 1 à 9 une seule fois.",
            "Quand la grille est remplie, repère dans chaque bloc les deux chiffres indiqués dans le tableau. Dans l'alphabet sémaphore de la page suivante, trouve la lettre correspondante. Lis les neuf lettres de gauche à droite, du haut vers le bas.",
        ],
        30,
        y,
        PAGE_W - 60,
        size=8.8,
        leading=11.5,
    )
    grid_y = 246
    grid_x = 44
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawString(grid_x, grid_y + 9 * 36 + 17, "SUDOKU")
    draw_sudoku_grid(canvas, grid_x, grid_y, 36)

    table_x = 408
    table_top = grid_y + 9 * 36 + 8
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 11)
    canvas.drawString(table_x, table_top + 17, "À DÉCODER APRÈS LE SUDOKU")
    canvas.setFont("Helvetica-Bold", 8.5)
    canvas.drawString(table_x, table_top - 2, "BLOC")
    canvas.drawString(table_x + 45, table_top - 2, "DEUX DRAPEAUX")
    row_h = 24
    for index, pair in enumerate(FLAG_DIGITS):
        row_y = table_top - 21 - (index + 1) * row_h
        canvas.setFillColor(PALE if index % 2 == 0 else WHITE)
        canvas.setStrokeColor(LIGHT)
        canvas.rect(table_x - 5, row_y, 160, row_h, fill=1, stroke=1)
        canvas.setFillColor(INK)
        canvas.setFont("Helvetica", 9)
        canvas.drawString(table_x + 2, row_y + 8, str(index + 1))
        canvas.drawString(table_x + 47, row_y + 8, f"{pair[0]} et {pair[1]}")

    draw_answer_boxes(canvas, "Message secret (9 lettres)", 9, 44, 177, 24)
    draw_wrapped(
        canvas,
        "Les blocs se lisent de gauche à droite, puis de haut en bas.",
        408,
        264,
        155,
        size=8.5,
        leading=10,
        color=DARK,
    )
    draw_footer(canvas, PAGE_W, "Sudoquoi? - page 1 / 2")
    canvas.showPage()

    y = draw_header(canvas, "ALPHABET SÉMAPHORE", "Aide de décodage pour Sudoquoi?", PAGE_W, PAGE_H)
    bottom = draw_instruction_box(
        canvas,
        ["Chaque lettre est formée par la position du drapeau du bras gauche et du drapeau du bras droit. Compare les deux chiffres d'un bloc avec les poses ci-dessous."],
        30,
        y,
        PAGE_W - 60,
        size=8.8,
        leading=11.5,
    )
    cols = 5
    card_w = 100
    card_h = 86
    gap_x = 8
    gap_y = 5
    start_x = 40
    start_top = bottom - 12
    for index, (letter, left, right) in enumerate(SEMAPHORE_SIGNALS):
        row = index // cols
        column = index % cols
        x = start_x + column * (card_w + gap_x)
        top = start_top - row * (card_h + gap_y)
        card_y = top - card_h
        canvas.setFillColor(WHITE)
        canvas.setStrokeColor(DARK)
        canvas.setLineWidth(0.7)
        canvas.rect(x, card_y, card_w, card_h, fill=1, stroke=1)
        canvas.setFillColor(INK)
        canvas.setFont("Helvetica-Bold", 13)
        canvas.drawString(x + 6, top - 16, letter)
        draw_semaphore_pose(canvas, x + card_w / 2, card_y + 30, left, right, scale=0.64)
    canvas.setFillColor(DARK)
    canvas.setFont("Helvetica", 7.5)
    canvas.drawString(40, 42, "Les deux bras partent des épaules du personnage. Les petits triangles représentent les drapeaux.")
    draw_footer(canvas, PAGE_W, "Sudoquoi? - page 2 / 2")
    canvas.showPage()
    canvas.save()


def draw_centered_wrapped(canvas: Canvas, text: str, x: float, y: float, width: float, size: float, leading: float) -> None:
    lines = simpleSplit(text, "Helvetica-Bold", size, width) or [""]
    canvas.setFont("Helvetica-Bold", size)
    canvas.setFillColor(INK)
    start_y = y + (len(lines) - 1) * leading / 2
    for index, line in enumerate(lines):
        canvas.drawCentredString(x + width / 2, start_y - index * leading, line)


def create_zebra(path: Path) -> None:
    canvas = Canvas(str(path), pagesize=landscape(LETTER))
    canvas.setTitle("Zebra en sauce - énigme junior imprimable")
    y = draw_header(canvas, "ZEBRA EN SAUCE", "Grille de déduction - cantine des objets perdus", LAND_W, LAND_H)
    bottom = draw_instruction_box(
        canvas,
        [
            "Chacun des quatre amis a un plat, un objet pour le manger et un breuvage. Chaque choix sert à une seule personne. Sers-toi des indices pour cocher ce qui va ensemble dans les six blocs.",
            "Sur papier, coche les associations possibles et barre celles qui sont impossibles. Les lettres dans les cases servent ensuite à trouver la réponse finale.",
        ],
        30,
        y,
        LAND_W - 60,
        size=8.2,
        leading=10.5,
    )

    grid_x = 29
    grid_top = bottom - 17
    group_w = 28
    label_w = 78
    cell_w = 52
    group_h = 20
    value_h = 40
    row_h = 19
    total_w = group_w + label_w + len(ZEBRA_COLUMNS) * 4 * cell_w
    total_h = group_h + value_h + 12 * row_h
    canvas.setFillColor(WHITE)
    canvas.setStrokeColor(INK)
    canvas.setLineWidth(1)
    canvas.rect(grid_x, grid_top - total_h, total_w, total_h, fill=1, stroke=1)

    association_x = grid_x + group_w + label_w
    header_y = grid_top
    canvas.setFillColor(PALE)
    canvas.rect(grid_x, header_y - group_h - value_h, group_w + label_w, group_h + value_h, fill=1, stroke=1)
    for index, category in enumerate(ZEBRA_COLUMNS):
        name, values = ZEBRA_CATEGORIES[category]
        x = association_x + index * 4 * cell_w
        canvas.setFillColor(PALE)
        canvas.setStrokeColor(INK)
        canvas.rect(x, header_y - group_h, 4 * cell_w, group_h, fill=1, stroke=1)
        canvas.setFillColor(INK)
        canvas.setFont("Helvetica-Bold", 8.5)
        canvas.drawCentredString(x + 2 * cell_w, header_y - 14, name.upper())
        for value_index, value in enumerate(values):
            value_x = x + value_index * cell_w
            canvas.setFillColor(PALE)
            canvas.rect(value_x, header_y - group_h - value_h, cell_w, value_h, fill=1, stroke=1)
            draw_centered_wrapped(canvas, value, value_x, header_y - group_h - value_h / 2, cell_w - 4, 6.2, 7.2)
        canvas.setLineWidth(1.4)
        canvas.line(x, header_y - total_h, x, header_y)
        canvas.line(x + 4 * cell_w, header_y - total_h, x + 4 * cell_w, header_y)

    row_groups = ["name", "drink", "dish"]
    row_offset = 0
    for group in row_groups:
        group_name, values = ZEBRA_CATEGORIES[group]
        group_y_top = header_y - group_h - value_h - row_offset * row_h
        canvas.setFillColor(PALE)
        canvas.rect(grid_x, group_y_top - 4 * row_h, group_w, 4 * row_h, fill=1, stroke=1)
        canvas.saveState()
        canvas.translate(grid_x + group_w / 2, group_y_top - 2 * row_h)
        canvas.rotate(90)
        canvas.setFillColor(INK)
        canvas.setFont("Helvetica-Bold", 7.5)
        canvas.drawCentredString(0, -2.5, group_name.upper())
        canvas.restoreState()
        for row, value in enumerate(values):
            row_y_top = group_y_top - row * row_h
            canvas.setFillColor(WHITE)
            canvas.setStrokeColor(INK)
            canvas.rect(grid_x + group_w, row_y_top - row_h, label_w, row_h, fill=1, stroke=1)
            draw_centered_wrapped(canvas, value, grid_x + group_w, row_y_top - row_h / 2, label_w - 6, 6.4, 7.2)
            for column_index, column_category in enumerate(ZEBRA_COLUMNS):
                block_x = association_x + column_index * 4 * cell_w
                block_key = (group, column_category)
                for column in range(4):
                    cell_x = block_x + column * cell_w
                    canvas.setFillColor(WHITE if block_key in ZEBRA_BLOCKS else PALE)
                    canvas.rect(cell_x, row_y_top - row_h, cell_w, row_h, fill=1, stroke=1)
                    if block_key in ZEBRA_BLOCKS:
                        canvas.setFillColor(MID)
                        canvas.setFont("Helvetica", 8)
                        canvas.drawCentredString(cell_x + cell_w / 2, row_y_top - row_h / 2 - 3, ZEBRA_BLOCKS[block_key][row][column])
                canvas.setStrokeColor(DARK)
                canvas.setLineWidth(1.25)
                canvas.line(block_x, row_y_top - row_h, block_x, row_y_top)
                canvas.line(block_x + 4 * cell_w, row_y_top - row_h, block_x + 4 * cell_w, row_y_top)
        row_offset += 4

    clues_top = grid_top - total_h - 16
    canvas.setFillColor(INK)
    canvas.setFont("Helvetica-Bold", 10)
    canvas.drawString(30, clues_top, "LES INDICES")
    clue_width = (LAND_W - 60) / 3 - 12
    for column in range(3):
        x = 30 + column * ((LAND_W - 60) / 3)
        for row in range(3):
            clue = ZEBRA_CLUES[column * 3 + row]
            clue_y = clues_top - 18 - row * 23
            canvas.setFillColor(INK)
            canvas.setFont("Helvetica-Bold", 8)
            canvas.drawString(x, clue_y, f"{column * 3 + row + 1}.")
            draw_wrapped(canvas, clue, x + 14, clue_y, clue_width - 14, size=7.3, leading=8.5)

    draw_footer(canvas, LAND_W, "Zebra en sauce")
    canvas.showPage()
    canvas.save()


def merge_pdfs(paths: Iterable[Path], output: Path) -> None:
    writer = PdfWriter()
    for path in paths:
        reader = PdfReader(str(path))
        for page in reader.pages:
            writer.add_page(page)
    with output.open("wb") as stream:
        writer.write(stream)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    files = [
        OUTPUT / "junior-cavalier-fou.pdf",
        OUTPUT / "junior-c-est-nono.pdf",
        OUTPUT / "junior-sudoquoi.pdf",
        OUTPUT / "junior-zebra-en-sauce.pdf",
    ]
    create_cavalier(files[0])
    create_pigpen(files[1])
    create_sudoku(files[2])
    create_zebra(files[3])
    merge_pdfs(files, OUTPUT / "enigmes-juniors-noir-blanc.pdf")
    for file in [*files, OUTPUT / "enigmes-juniors-noir-blanc.pdf"]:
        print(file)


if __name__ == "__main__":
    main()
