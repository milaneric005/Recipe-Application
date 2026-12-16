import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { CommentSort, RecipeComment } from '../../../../shared/models/comment';
import { CommentService } from '../../services/comment.service';
import { CommentItem, MAX_COMMENT_LENGTH } from '../comment-item/comment-item';

@Component({
  selector: 'app-recipe-comments',
  imports: [ReactiveFormsModule, RouterLink, CommentItem],
  templateUrl: './recipe-comments.html',
  styleUrl: './recipe-comments.css',
})
export class RecipeComments implements OnInit {
  private readonly commentService = inject(CommentService);
  private readonly auth = inject(AuthService);

  readonly recipeId = input.required<number>();

  readonly maxLength = MAX_COMMENT_LENGTH;

  readonly comments = signal<RecipeComment[]>([]);
  readonly sort = signal<CommentSort>('newest');
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly posting = signal(false);
  readonly postError = signal<string | null>(null);

  readonly loggedIn = computed(() => this.auth.currentUser() !== null);

  // number of visible comments including replies (removed ones are only placeholders)
  readonly count = computed(() => this.countVisible(this.comments()));

  readonly newComment = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(MAX_COMMENT_LENGTH), Validators.pattern(/\S/)],
  });

  ngOnInit(): void {
    this.load();
  }

  changeSort(sort: CommentSort): void {
    if (sort !== this.sort()) {
      this.sort.set(sort);
      this.load();
    }
  }

  load(): void {
    this.loadError.set(null);
    this.commentService.getForRecipe(this.recipeId(), this.sort()).subscribe({
      next: (comments) => {
        this.comments.set(comments);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  post(): void {
    if (this.newComment.invalid || this.posting()) {
      this.newComment.markAsTouched();
      return;
    }
    this.posting.set(true);
    this.postError.set(null);
    this.commentService
      .create(this.recipeId(), { body: this.newComment.value.trim(), parentId: null })
      .subscribe({
        next: () => {
          this.posting.set(false);
          this.newComment.reset();
          this.load();
        },
        error: (err) => {
          this.posting.set(false);
          this.postError.set(apiErrorMessage(err));
        },
      });
  }

  private countVisible(list: RecipeComment[]): number {
    return list.reduce((sum, c) => sum + (c.removed ? 0 : 1) + this.countVisible(c.replies), 0);
  }
}