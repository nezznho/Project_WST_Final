<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>{{ $report['title'] }}</title>
    <style>
        @page { margin: 28px 32px; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #1e293b; }
        .header { border-bottom: 2px solid #0f766e; padding-bottom: 8px; margin-bottom: 12px; }
        .header table { width: 100%; }
        .office { font-size: 14px; font-weight: bold; color: #0f766e; }
        .muted { color: #64748b; }
        h1 { font-size: 15px; margin: 4px 0 2px; }
        .summary { width: 100%; margin: 10px 0 14px; border-collapse: separate; border-spacing: 6px 0; }
        .summary td { border: 1px solid #e2e8f0; border-radius: 4px; padding: 6px 8px; }
        .summary .value { font-size: 14px; font-weight: bold; }
        table.data { width: 100%; border-collapse: collapse; }
        table.data th { background: #f1f5f9; text-align: left; padding: 5px 6px; border-bottom: 1px solid #cbd5e1; }
        table.data td { padding: 4px 6px; border-bottom: 1px solid #e2e8f0; }
        table.data tr:nth-child(even) td { background: #fafafa; }
        .footer { position: fixed; bottom: -12px; left: 0; right: 0; font-size: 8px; color: #94a3b8; text-align: center; }
    </style>
</head>
<body>
    <div class="header">
        <table>
            <tr>
                @if ($office['logo'])
                    <td style="width: 54px;"><img src="{{ $office['logo'] }}" style="height: 48px;" alt=""></td>
                @endif
                <td>
                    <div class="office">{{ $office['name'] }}</div>
                    <div class="muted">{{ $office['address'] }}</div>
                    <div class="muted">{{ $office['contact'] }}</div>
                </td>
                <td style="text-align: right;" class="muted">HealthUP<br>Integrated Community Operation Platform</td>
            </tr>
        </table>
    </div>

    <h1>{{ $report['title'] }}</h1>
    <div class="muted">{{ $report['description'] }}</div>
    <div class="muted">Period: {{ \Carbon\Carbon::parse($report['period']['from'])->format('M j, Y') }} to {{ \Carbon\Carbon::parse($report['period']['to'])->format('M j, Y') }}</div>

    <table class="summary">
        <tr>
            @foreach ($report['summary'] as $item)
                <td><div class="muted">{{ $item['label'] }}</div><div class="value">{{ $item['value'] }}</div></td>
            @endforeach
        </tr>
    </table>

    <table class="data">
        <thead>
            <tr>
                @foreach ($report['columns'] as $column)
                    <th>{{ $column['label'] }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @forelse ($report['rows'] as $row)
                <tr>
                    @foreach ($report['columns'] as $column)
                        <td>{{ $row[$column['key']] ?? '-' }}</td>
                    @endforeach
                </tr>
            @empty
                <tr><td colspan="{{ count($report['columns']) }}" class="muted">No data for this period.</td></tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer">Generated {{ now()->format('M j, Y g:i A') }} by {{ $generatedBy }} · Confidential: for official MHO use only</div>
</body>
</html>
