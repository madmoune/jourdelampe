import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AiPortalState } from '../ai-home/ai-portal-state';
import { RiddleAccess } from './riddle-access';
import { RiddleGame } from './riddle-game';
import { RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from './riddle-release';

@Component({
  selector: 'app-riddle-hub',
  imports: [RouterLink, RiddleAccess, RiddleGame],
  templateUrl: './riddle-hub.html',
  styleUrls: ['./riddle-layout.scss', './riddle-hub.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RiddleHub {
  private readonly preview = inject(RIDDLE_PREVIEW);
  protected readonly homePath = this.preview ? RIDDLE_PREVIEW_PATH : '/';
  protected readonly teamProgressPath =
    (this.preview ? RIDDLE_PREVIEW_PATH : '') + '/avancement-equipe';
  protected readonly portal = inject(AiPortalState);
  protected readonly router = inject(Router);
}
