import { ROC_CODES_REVIEWED } from '../domain';
import { CheckerPage } from '../features/checker/CheckerPage';
import { SCOPE_NOTE } from '../messages/labels';

export function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <span className="rounded-md bg-brand-600 px-1.5 py-0.5 font-mono text-xs font-bold tracking-wider text-white" aria-hidden="true">
            CIN
          </span>
          <span className="text-base font-semibold text-slate-900">CIN &amp; LLPIN Checker</span>
          <span className="hidden text-sm text-slate-600 sm:inline">· format check for Indian company numbers</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 max-w-3xl sm:mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-balance text-slate-900 sm:text-display">
            Check CINs and LLPINs in bulk
          </h1>
          <p className="mt-2 text-base text-pretty text-slate-600">
            Paste a list and see what each number means: company or LLP, listed or not, state, year and company type.
            If one is wrong, we show you exactly where.
          </p>
        </div>
        <CheckerPage />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl space-y-1 px-4 py-6 text-sm text-slate-600 sm:px-6">
          <p>
            <span className="font-semibold text-slate-800">About this check: </span>
            {SCOPE_NOTE} To confirm a company’s status, look it up in MCA records.
          </p>
          <p>
            State and company-type codes last reviewed {ROC_CODES_REVIEWED}. Codes we don’t recognise are flagged for checking,
            not rejected.
          </p>
        </div>
      </footer>
    </div>
  );
}
