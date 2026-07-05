import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideArrowLeft, LucideList, LucideLogOut, LucideMoon, LucidePlus, LucideSun, LucideUser } from '@lucide/angular';
import { filter } from 'rxjs';
import { AuthService } from './core/auth.service';
import { ErrorService } from './core/error.service';
import { ThemeService } from './core/theme.service';

interface BackLink {
  label: string;
  commands: unknown[];
}

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideArrowLeft,
    LucideList,
    LucideLogOut,
    LucideMoon,
    LucidePlus,
    LucideSun,
    LucideUser,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly errors = inject(ErrorService);
  readonly theme = inject(ThemeService);
  readonly backLink = signal<BackLink | null>(null);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  constructor() {
    this.updateBackLink();
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.updateBackLink());
  }

  private updateBackLink(): void {
    let child = this.route.snapshot;
    while (child.firstChild) child = child.firstChild;
    this.backLink.set((child.data['backLink'] as BackLink | undefined) ?? null);
  }
}
