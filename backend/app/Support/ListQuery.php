<?php

namespace App\Support;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Shared handling of the list query-string every admin list endpoint accepts:
 *   ?page= &per_page= &search= &sort= &direction= &from= &to=
 *
 *   $query = ListQuery::for(Patient::query(), $request)
 *       ->search(['first_name', 'last_name', 'patient_code'])
 *       ->sort(['name' => 'last_name', 'registered' => 'created_at'], 'registered')
 *       ->dateRange('created_at')
 *       ->paginate();
 */
class ListQuery
{
    public function __construct(private Builder $query, private readonly Request $request) {}

    public static function for(Builder $query, Request $request): self
    {
        return new self($query, $request);
    }

    /**
     * Case-insensitive LIKE search. Use "relation.column" to search a related model.
     */
    public function search(array $columns): self
    {
        $term = trim((string) $this->request->input('search', ''));
        if ($term === '') {
            return $this;
        }

        $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $term).'%';

        $this->query->where(function (Builder $q) use ($columns, $like) {
            foreach ($columns as $column) {
                if (str_contains($column, '.')) {
                    [$relation, $field] = explode('.', $column, 2);
                    $q->orWhereHas($relation, fn (Builder $r) => $r->where($field, 'like', $like));
                } else {
                    $q->orWhere($q->getModel()->qualifyColumn($column), 'like', $like);
                }
            }
        });

        return $this;
    }

    /**
     * @param  array<string, string|\Closure>  $allowed  public sort key => column (or closure(Builder, dir))
     */
    public function sort(array $allowed, string $defaultKey, string $defaultDirection = 'desc'): self
    {
        $key = (string) $this->request->input('sort', $defaultKey);
        $direction = strtolower((string) $this->request->input('direction', $defaultDirection)) === 'asc' ? 'asc' : 'desc';

        if (! array_key_exists($key, $allowed)) {
            $key = $defaultKey;
            $direction = $defaultDirection;
        }

        $target = $allowed[$key];
        $target instanceof \Closure
            ? $target($this->query, $direction)
            : $this->query->orderBy($target, $direction);

        // Stable order for equal values
        $this->query->orderBy($this->query->getModel()->getQualifiedKeyName(), $direction);

        return $this;
    }

    /** Filter `column` between ?from= and ?to= (dates, inclusive). */
    public function dateRange(string $column, string $fromKey = 'from', string $toKey = 'to'): self
    {
        if ($from = $this->request->date($fromKey)) {
            $this->query->where($column, '>=', $from->startOfDay());
        }
        if ($to = $this->request->date($toKey)) {
            $this->query->where($column, '<=', $to->endOfDay());
        }

        return $this;
    }

    /** Apply `where column = value` when the query-string key is present. */
    public function filter(string $key, ?string $column = null): self
    {
        $value = $this->request->input($key);
        if ($value !== null && $value !== '') {
            is_array($value)
                ? $this->query->whereIn($column ?? $key, $value)
                : $this->query->where($column ?? $key, $value);
        }

        return $this;
    }

    /** Apply a custom callback when the key is present. */
    public function when(string $key, callable $callback): self
    {
        $value = $this->request->input($key);
        if ($value !== null && $value !== '') {
            $callback($this->query, $value);
        }

        return $this;
    }

    public function query(): Builder
    {
        return $this->query;
    }

    public function paginate(): LengthAwarePaginator
    {
        return $this->query->paginate(self::perPage($this->request))->withQueryString();
    }

    public static function perPage(Request $request, int $default = 15): int
    {
        return min(max((int) $request->input('per_page', $default), 1), 100);
    }
}
