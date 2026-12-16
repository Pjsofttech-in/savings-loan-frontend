import logo from "../assets/Pj Soft.png";

export default function PublicLanding() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
        <img src={logo} alt="PJSoftTech logo" className="h-11 w-11 rounded-lg object-contain" />
        <div>
          <strong className="block text-sm text-slate-900">PJSoftTech Pvt. Ltd.</strong>
          <span className="text-xs text-slate-500">Private Members Savings &amp; Loan Group</span>
        </div>
      </header>
      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-16">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Member-owned · Community-led</span>
        <h1 className="mt-4 text-4xl font-black leading-tight text-slate-900 sm:text-5xl">
          Supporting our members&apos; financial goals.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
          The member and administration services are private. This public page does not display member records or account information.
        </p>
        <div className="mt-8 rounded-xl border border-teal-100 bg-white p-5 shadow-sm">
          <h2 className="m-0 text-sm font-bold text-slate-900">Loan and savings services</h2>
          <p className="mb-0 mt-2 text-sm leading-6 text-slate-600">
            Loan applications, savings records, and member accounts are available only through the group&apos;s secured services.
          </p>
        </div>
      </section>
      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-500">
        PJSoftTech · Private Members Savings &amp; Loan Group
      </footer>
    </main>
  );
}
