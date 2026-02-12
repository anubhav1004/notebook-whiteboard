'use client';

import { SolveResponse } from '../lib/types';

interface ParsedViewProps {
  response: SolveResponse | null;
}

export function ParsedView({ response }: ParsedViewProps) {
  if (!response) {
    return null;
  }

  const { parsed, solution } = response;

  return (
    <div className="parsed-view">
      <h3>Parsed Values</h3>

      <div className="section">
        <h4>Known Values</h4>
        <ul>
          {Object.entries(parsed.knowns).map(([key, value]) => (
            <li key={key}>
              <span className="symbol">{value.symbol}</span> = {value.value} {value.unit}
            </li>
          ))}
        </ul>
      </div>

      <div className="section">
        <h4>Unknowns</h4>
        <ul>
          {parsed.unknowns.map((unknown) => (
            <li key={unknown}>{unknown.replace('_', ' ')}</li>
          ))}
        </ul>
      </div>

      <div className="section">
        <h4>Assumptions</h4>
        <ul className="assumptions">
          {parsed.assumptions.map((assumption, i) => (
            <li key={i}>{assumption}</li>
          ))}
        </ul>
      </div>

      {solution.verification && (
        <div className="section">
          <h4>
            Verification{' '}
            <span className={solution.verification.passed ? 'pass' : 'fail'}>
              {solution.verification.passed ? 'PASSED' : 'FAILED'}
            </span>
          </h4>
          <ul className="checks">
            {solution.verification.checks.map((check, i) => (
              <li key={i} className={check.passed ? 'check-pass' : 'check-fail'}>
                {check.passed ? '✓' : '✗'} {check.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      <style jsx>{`
        .parsed-view {
          padding: 16px;
          background: #f8f9fa;
          border-radius: 8px;
          font-size: 14px;
        }

        h3 {
          margin: 0 0 16px 0;
          font-size: 16px;
          color: #1a1a2e;
        }

        .section {
          margin-bottom: 16px;
        }

        .section:last-child {
          margin-bottom: 0;
        }

        h4 {
          margin: 0 0 8px 0;
          font-size: 14px;
          color: #333;
        }

        ul {
          margin: 0;
          padding-left: 20px;
        }

        li {
          margin-bottom: 4px;
          color: #555;
        }

        .symbol {
          font-family: 'Courier New', monospace;
          font-weight: bold;
          color: #0f3460;
        }

        .assumptions {
          font-size: 12px;
          color: #777;
        }

        .pass {
          color: #16a085;
          font-size: 12px;
          font-weight: bold;
        }

        .fail {
          color: #e94560;
          font-size: 12px;
          font-weight: bold;
        }

        .checks {
          list-style: none;
          padding-left: 0;
        }

        .check-pass {
          color: #16a085;
        }

        .check-fail {
          color: #e94560;
        }
      `}</style>
    </div>
  );
}
