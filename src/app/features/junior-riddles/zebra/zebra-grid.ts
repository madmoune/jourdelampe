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
  protected readonly blocks = ZEBRA_BLOCKS;
  protected readonly hasMarks = computed(() => Object.keys(this.marks()).length > 0);
  protected readonly verdict = computed(() => gridVerdict(this.marks()));
  protected readonly cellState = cellState;

  protected click(block: ZebraBlock, row: number, column: number): void {
    this.save(cycleCell(this.marks(), block, row, column));
  }

  protected clear(): void {
    this.save({});
  }

  protected label(block: ZebraBlock, row: number, column: number, state: ZebraCell): string {
    const rowValue = this.categories[block.row].values[row];
    const columnValue = this.categories[block.column].values[column];
    const letter = block.letters[row][column];
    return `${rowValue} et ${columnValue}, lettre ${letter} : ${CELL_LABELS[state]}`;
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
