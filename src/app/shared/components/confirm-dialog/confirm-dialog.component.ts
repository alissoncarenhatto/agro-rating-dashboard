import { ChangeDetectionStrategy, Component, ElementRef, HostListener, ViewChild, effect, input, output } from '@angular/core';
import { LucideTriangleAlert } from '@lucide/angular';

@Component({
  selector: 'app-confirm-dialog',
  imports: [LucideTriangleAlert],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input('Confirmar ação');
  readonly message = input('');
  readonly confirmLabel = input('Confirmar');
  readonly variant = input<'default' | 'danger'>('default');
  readonly confirm = output<void>();
  readonly cancel = output<void>();
  readonly titleId = `confirm-dialog-title-${Math.random().toString(36).slice(2)}`;

  @ViewChild('dialogPanel') private dialogPanel?: ElementRef<HTMLElement>;
  @ViewChild('cancelButton') private cancelButton?: ElementRef<HTMLButtonElement>;

  constructor() {
    effect(() => {
      if (!this.open()) return;
      setTimeout(() => this.cancelButton?.nativeElement.focus());
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.cancel.emit();
  }

  trapFocus(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;

    const focusable = this.dialogPanel?.nativeElement.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable?.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
