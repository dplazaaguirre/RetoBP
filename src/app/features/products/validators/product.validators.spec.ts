import { FormControl, FormGroup } from '@angular/forms';
import {
  addOneYear,
  getTodayDate,
  releaseDateValidator,
  revisionDateValidator
} from './product.validators';

describe('Product validators', () => {
  it('builds today and leap-aware revision dates', () => {
    expect(getTodayDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(addOneYear('')).toBe('');
    expect(addOneYear('2024-02-29')).toBe('2025-02-28');
    expect(addOneYear('2026-12-02')).toBe('2027-12-02');
  });

  it('allows empty release dates and validates past dates', () => {
    expect(releaseDateValidator(new FormControl(''))).toBeNull();

    const result = releaseDateValidator(new FormControl('2000-01-01'));
    expect(result).toEqual({ invalidReleaseDate: true });
  });

  it('allows missing revision values and validates mismatches', () => {
    const empty = new FormGroup({
      date_release: new FormControl(''),
      date_revision: new FormControl('')
    });
    expect(revisionDateValidator(empty)).toBeNull();

    const mismatch = new FormGroup({
      date_release: new FormControl('2026-12-02'),
      date_revision: new FormControl('2028-12-02')
    });
    expect(revisionDateValidator(mismatch)).toEqual({ invalidRevisionDate: true });

    const valid = new FormGroup({
      date_release: new FormControl('2026-12-02'),
      date_revision: new FormControl('2027-12-02')
    });
    expect(revisionDateValidator(valid)).toBeNull();
  });
});
