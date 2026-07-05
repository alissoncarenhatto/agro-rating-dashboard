import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface TableBadge {
  text: string;
  className: string;
}

export interface TableColumn<T> {
  key: string;
  header: string;
  sortable?: string;
  cell: (row: T) => string | number;
  className?: (row: T) => string;
  badge?: (row: T) => TableBadge;
}

@Component({
  selector: 'app-table',
  templateUrl: './table.component.html',
  styleUrl: './table.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent<T> {
  readonly columns = input.required<TableColumn<T>[]>();
  readonly rows = input<T[]>([]);
  readonly emptyMessage = input('Nenhum registro encontrado.');
  readonly trackBy = input<(row: T) => string | number>((row) => JSON.stringify(row));
  readonly sort = output<string>();
  readonly rowSelected = output<T>();
}
