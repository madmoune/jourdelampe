import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import {
  cellState,
  cycleCell,
  gridVerdict,
  parseMarks,
  type ZebraBlock,
  type ZebraCell,
  type ZebraMarks,
  ZEBRA_BLOCKS,
  ZEBRA_CATEGORIES,
} from './zebra.model';

const CELL_LABELS: Record<ZebraCell, string> = {
  yes: 'cochée',
  no: 'barrée',
  blocked: 'bloquée par une autre association',
  empty: 'à déterminer',
};

@Component({
  selector: 'app-junior-zebra-grid',
  templateUrl: './zebra-grid.html',
  styleUrl: './zebra-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuniorZebraGrid {
  readonly storageKey = input.required<string>();
  private readonly browser = inject(DOCUMENT).defaultView;
  protected readonly marks = linkedSignal({
    source: this.storageKey,
    computation: (key) => this.restore(key),
  });
  protected readonly categories = ZEBRA_CATEGORIES;
  protected readonly columns = ['food', 'dish', 'drink'] as const;
  protected readonly columnCount = this.columns.reduce(
    (count, column) => count + this.categories[column].values.length,
    0,
  );
  protected readonly rowGroups = (['name', 'drink', 'dish'] as const).map((id) => {
    const blocks = ZEBRA_BLOCKS.filter((block) => block.row === id);
    const usedColumns = blocks.reduce(
      (count, block) => count + this.categories[block.column].values.length,
      0,
    );
    return { id, ...this.categories[id], blocks, unusedColumns: this.columnCount - usedColumns };
  });
  protected readonly hasMarks = computed(() => Object.keys(this.marks()).length > 0);
  protected readonly verdict = computed(() => gridVerdict(this.marks()));
  protected readonly cellState = cellState;

  protected click(block: ZebraBlock, row: number, column: number): void {
    this.save(cycleCell(this.marks(), block, row, column));
  }

  protected clear(): void {
    this.save({});
  }

  protected label(rowValue: string, columnValue: string, state: ZebraCell, letter: string): string {
    const letterDescription = letter ? `, lettre ${letter}` : '';
    return `${rowValue} et ${columnValue}${letterDescription} : ${CELL_LABELS[state]}`;
  }

  private save(marks: ZebraMarks): void {
    this.marks.set(marks);
    try {
      this.browser?.localStorage.setItem(this.storageKey(), JSON.stringify(marks));
    } catch {
      // Les marques restent disponibles en mémoire.
    }
  }

  private restore(key: string): ZebraMarks {
    try {
      return parseMarks(JSON.parse(this.browser?.localStorage.getItem(key) ?? 'null'));
    } catch {
      return {};
    }
  }
}
