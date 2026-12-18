import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TeamMetaSuccess } from './features/riddles/team-meta-success';

@Component({
  imports: [RouterOutlet, TeamMetaSuccess],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
