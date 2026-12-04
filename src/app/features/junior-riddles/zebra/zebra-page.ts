import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JUNIOR_ZEBRA_ID } from '../../riddles/riddle-pages';
import { JuniorRiddlePage } from '../junior-riddle-page';
import { JuniorZebraPlay } from './zebra-play';

@Component({
  selector: 'app-junior-zebra-page',
  imports: [JuniorRiddlePage, JuniorZebraPlay],
  templateUrl: './zebra-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuniorZebraPage {
  protected readonly riddleId = JUNIOR_ZEBRA_ID;
  protected readonly flavorText =
    'À la cantine, il manquait de vaisselle. La cuisinière a fouillé dans les objets perdus. Retrouve le repas, la vaisselle et le breuvage de chacun.';
}
