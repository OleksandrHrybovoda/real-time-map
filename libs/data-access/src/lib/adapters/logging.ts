import {
  Injectable,
  ErrorHandler,
  inject,
} from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly snackBar = inject(MatSnackBar);

  public handleError(error: unknown): void {
    console.error(error);
    this.snackBar.open('Something went wrong.', 'Dismiss', {
      duration: 5000,
    });
  }
}
