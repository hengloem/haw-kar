import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { PlanService } from '../../core/services/plan.service';

@Component({
  selector: 'app-event-shell',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="event-shell-content">
      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    .event-shell-content {
      width: 100%;
      min-height: 100%;
      display: flex;
      flex-direction: column;
    }
  `]
})
export class EventShellComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly planService = inject(PlanService);

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.planService.setActivePlan(id);
      }
    });
  }
}
