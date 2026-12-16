import { Component, input } from '@angular/core';
import { FormArray, ReactiveFormsModule } from '@angular/forms';
import { PREPARATION_TYPES } from '../../../../shared/models/recipe';
import { StepGroup, createStepGroup } from '../../forms/step-form';

@Component({
  selector: 'app-step-editor',
  imports: [ReactiveFormsModule],
  template: `
    @for (group of steps().controls; track group; let i = $index; let first = $first; let last = $last) {
      <div class="step card" [formGroup]="group">
        <div class="step-head">
          <strong>Step {{ i + 1 }}</strong>
          <span class="spacer"></span>
          <button type="button" class="ghost" [disabled]="first" (click)="move(i, -1)" [attr.aria-label]="'Move step ' + (i + 1) + ' up'">↑</button>
          <button type="button" class="ghost" [disabled]="last" (click)="move(i, 1)" [attr.aria-label]="'Move step ' + (i + 1) + ' down'">↓</button>
          <button type="button" class="ghost danger" (click)="remove(i)" [attr.aria-label]="'Delete step ' + (i + 1)">Delete</button>
        </div>

        <label [for]="'step-title-' + i">Title</label>
        <input [id]="'step-title-' + i" formControlName="title" maxlength="200" />
        @if (group.controls.title.touched && group.controls.title.hasError('required')) {
          <p class="err">Title is required.</p>
        }

        <label [for]="'step-description-' + i">Instructions</label>
        <textarea [id]="'step-description-' + i" rows="3" maxlength="5000" formControlName="description"></textarea>
        @if (group.controls.description.touched && group.controls.description.hasError('required')) {
          <p class="err">Instructions are required.</p>
        }

        <div class="row">
          <div>
            <label [for]="'step-type-' + i">Preparation type</label>
            <select [id]="'step-type-' + i" formControlName="preparationType">
              @for (t of types; track t.value) {
                <option [value]="t.value">{{ t.label }}</option>
              }
            </select>
          </div>
          <div>
            <label [for]="'step-duration-' + i">Duration (min){{ needsDuration(group) ? ' *' : '' }}</label>
            <input [id]="'step-duration-' + i" type="number" min="1" formControlName="durationMinutes" />
          </div>
        </div>
        @if (
          group.hasError('durationRequired') &&
          (group.controls.durationMinutes.touched || group.controls.preparationType.touched)
        ) {
          <p class="err">Duration is required for this preparation type.</p>
        }
        @if (group.controls.durationMinutes.touched && group.controls.durationMinutes.invalid) {
          <p class="err">Duration must be a whole number of minutes, at least 1.</p>
        }
      </div>
    } @empty {
      <p class="muted">No steps yet.</p>
    }
    <button type="button" (click)="add()">+ Add step</button>
  `,
  styles: [`
    .step { padding: 14px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 6px; }
    .step-head { display: flex; align-items: center; gap: 6px; }
    .spacer { flex: 1; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .row > div { display: flex; flex-direction: column; gap: 6px; }
    label { font-weight: 600; margin-top: 6px; }
    .ghost { background: transparent; color: var(--ink); border: 1px solid var(--line); padding: 4px 10px; }
    .ghost:disabled { opacity: 0.4; cursor: default; }
    .danger { color: var(--tomato); }
    .err { color: var(--tomato); margin: 0; font-size: 0.9rem; }
    .muted { color: var(--muted); }
    @media (max-width: 600px) {
      .row { grid-template-columns: 1fr; }
    }
  `],
})
export class StepEditor {
  readonly steps = input.required<FormArray<StepGroup>>();
  readonly types = PREPARATION_TYPES;

  add(): void {
    this.steps().push(createStepGroup());
  }

  remove(index: number): void {
    this.steps().removeAt(index);
  }

  move(index: number, delta: -1 | 1): void {
    const array = this.steps();
    const target = index + delta;
    if (target < 0 || target >= array.length) {
      return;
    }
    const control = array.at(index);
    array.removeAt(index);
    array.insert(target, control);
  }

  needsDuration(group: StepGroup): boolean {
    return PREPARATION_TYPES.find((t) => t.value === group.controls.preparationType.value)?.needsDuration ?? false;
  }
}