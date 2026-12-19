import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { PlayerProgress } from './features/riddles/player-progress';
import { RIDDLE_PREVIEW_PATH } from './features/riddles/riddle-release';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  constructor() {
    const router = inject(Router);
    const progress = inject(PlayerProgress);
    let previous: { context: string; solved: boolean } | undefined;
    effect(() => {
      const context = progress.finaleContext();
      if (!context) {
        previous = undefined;
        return;
      }
      const solved = progress.finaleUnlocked();
      const justSolved = previous?.context === context && !previous.solved && solved;
      previous = { context, solved };
      if (!justSolved) return;
      const path = router.url.split(/[?#]/)[0];
      if (['/gestion-enigmes', '/maintenance-citations'].includes(path)) return;
      const preview = path === RIDDLE_PREVIEW_PATH || path.startsWith(RIDDLE_PREVIEW_PATH + '/');
      void router.navigateByUrl(preview ? RIDDLE_PREVIEW_PATH : '/', { replaceUrl: true });
    });
  }
}
