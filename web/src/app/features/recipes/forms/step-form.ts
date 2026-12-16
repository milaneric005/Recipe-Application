import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { PREPARATION_TYPES, PreparationType, Step } from '../../../shared/models/recipe';

/** Conditional validator: duration is required unless the type is NO_HEAT / OTHER. */
export function durationValidator(group: AbstractControl): ValidationErrors | null {
  const type = group.get('preparationType')?.value as PreparationType;
  const duration = group.get('durationMinutes')?.value;
  const needs = PREPARATION_TYPES.find((t) => t.value === type)?.needsDuration ?? false;
  const empty = duration === null || duration === undefined || duration === '';
  return needs && empty ? { durationRequired: true } : null;
}

export function createStepGroup(step?: Step) {
  return new FormGroup(
    {
      title: new FormControl(step?.title ?? '', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(200)],
      }),
      description: new FormControl(step?.description ?? '', { nonNullable: true }),
      preparationType: new FormControl<PreparationType>(step?.preparationType ?? 'NO_HEAT', {
        nonNullable: true,
      }),
      durationMinutes: new FormControl<number | null>(step?.durationMinutes ?? null, [
        Validators.min(1),
      ]),
    },
    { validators: durationValidator },
  );
}

export type StepGroup = ReturnType<typeof createStepGroup>;