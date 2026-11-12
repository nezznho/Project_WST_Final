<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/**
 * Turns any report (see ReportService) into an Excel / CSV sheet.
 * The first rows hold the office header and the report period.
 */
class ReportExport implements FromArray, ShouldAutoSize, WithHeadings, WithStyles, WithTitle
{
    public function __construct(private readonly array $report, private readonly array $office, private readonly bool $withHeader = true) {}

    public function headings(): array
    {
        $columns = collect($this->report['columns'])->pluck('label')->all();

        if (! $this->withHeader) {
            return $columns;
        }

        return [
            [$this->office['name']],
            [$this->report['title']],
            ['Period: '.$this->report['period']['from'].' to '.$this->report['period']['to']],
            [],
            $columns,
        ];
    }

    public function array(): array
    {
        $keys = collect($this->report['columns'])->pluck('key');

        return collect($this->report['rows'])
            ->map(fn ($row) => $keys->map(fn ($key) => $row[$key] ?? '')->all())
            ->all();
    }

    public function styles(Worksheet $sheet): array
    {
        return $this->withHeader ? [1 => ['font' => ['bold' => true, 'size' => 13]], 2 => ['font' => ['bold' => true]], 5 => ['font' => ['bold' => true]]] : [1 => ['font' => ['bold' => true]]];
    }

    public function title(): string
    {
        return mb_substr($this->report['title'], 0, 31);
    }
}
