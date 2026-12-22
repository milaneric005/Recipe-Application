import { Component, OnDestroy, computed, input, model, signal } from '@angular/core';

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

interface Preview {
  file: File;
  url: string;
}

// choose or drag photos; checks type, size and count before anything is sent to the server
@Component({
  selector: 'app-photo-picker',
  templateUrl: './photo-picker.html',
  styleUrl: './photo-picker.css',
})
export class PhotoPicker implements OnDestroy {
  readonly maxFiles = input(3);
  readonly disabled = input(false);
  readonly label = input('Add photos of your dish');

  // two-way binding: [(files)]="photos"
  readonly files = model<File[]>([]);

  readonly dragging = signal(false);
  readonly error = signal<string | null>(null);

  readonly accept = PHOTO_TYPES.join(',');
  readonly inputId = `photo-input-${Math.random().toString(36).slice(2, 9)}`;

  private urls = new Map<File, string>();

  readonly previews = computed<Preview[]>(() => {
    const current = this.files();
    // free object urls of removed files
    for (const [file, url] of this.urls) {
      if (!current.includes(file)) {
        URL.revokeObjectURL(url);
        this.urls.delete(file);
      }
    }
    return current.map((file) => {
      let url = this.urls.get(file);
      if (!url) {
        url = URL.createObjectURL(file);
        this.urls.set(file, url);
      }
      return { file, url };
    });
  });

  readonly full = computed(() => this.files().length >= this.maxFiles());

  onInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.add(Array.from(input.files ?? []));
    input.value = ''; // the same file can be chosen again after removing it
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.disabled() && !this.full()) {
      this.dragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (this.disabled()) {
      return;
    }
    this.add(Array.from(event.dataTransfer?.files ?? []));
  }

  remove(file: File): void {
    this.files.update((files) => files.filter((f) => f !== file));
    this.error.set(null);
  }

  ngOnDestroy(): void {
    this.urls.forEach((url) => URL.revokeObjectURL(url));
    this.urls.clear();
  }

  private add(chosen: File[]): void {
    if (chosen.length === 0) {
      return;
    }
    const accepted: File[] = [];
    let message: string | null = null;

    for (const file of chosen) {
      if (!PHOTO_TYPES.includes(file.type)) {
        message = `"${file.name}" is not a JPG, PNG or WEBP photo.`;
      } else if (file.size > MAX_PHOTO_SIZE) {
        message = `"${file.name}" is larger than 5 MB.`;
      } else if (this.files().length + accepted.length >= this.maxFiles()) {
        message = `You can add at most ${this.maxFiles()} photos.`;
      } else {
        accepted.push(file);
      }
    }

    this.error.set(message); 
    if (accepted.length > 0) {
      this.files.update((files) => [...files, ...accepted]);
    }
  }
}