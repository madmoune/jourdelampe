import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AiPortalState } from '../ai-home/ai-portal-state';
import { RiddleAccess } from '../riddles/riddle-access';
import { RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from '../riddles/riddle-release';
import { JuniorRiddleGame } from './junior-riddle-game';

@Component({
  selector: 'app-junior-riddles-page',
  imports: [RouterLink, RiddleAccess, JuniorRiddleGame],
  templateUrl: './junior-riddles-page.html',
  styleUrls: ['../riddles/riddle-layout.scss', './junior-riddles-page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuniorRiddlesPage {
  protected readonly preview = inject(RIDDLE_PREVIEW);
  protected readonly homePath = this.preview ? RIDDLE_PREVIEW_PATH : '/';
  protected readonly router = inject(Router);
  protected readonly portal = inject(AiPortalState);
}
