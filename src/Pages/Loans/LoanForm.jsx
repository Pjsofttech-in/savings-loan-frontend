import { useEffect, useMemo, useState } from "react";
import apiClient from "../../services/apiClient";
import { createLoan, fetchLoanEligibility } from "../../services/loanService";
import { localDateString, money } from "./loanUtils";

function firstDueDate() {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + 1);
  return localDateString(date);
}

export default function LoanForm({ onSuccess }) {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({
    memberId: "",
    guarantor1Id: "",
    guarantor2Id: "",
    amount: "",
    termMonths: "12",
    annualInterestRate: "0",
    applicationDate: localDateString(new Date()),
    dueDate: firstDueDate(),
    purpose: "",
  });
  const [eligibilityResult, setEligibilityResult] = useState(null);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiClient.get("/api/members")
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error("The member service returned an invalid list.");
        if (active) setMembers(data);
      })
      .catch((loadError) => {
        if (active) setError(loadError.response?.data?.message || loadError.message || "Could not load members.");
      })
      .finally(() => { if (active) setLoadingMembers(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!form.memberId) return undefined;
    let active = true;
    const memberId = Number(form.memberId);
    fetchLoanEligibility(memberId)
      .then((data) => { if (active) setEligibilityResult({ memberId, data, error: "" }); })
      .catch((loadError) => {
        if (active) {
          setEligibilityResult({
            memberId,
            data: null,
            error: loadError.response?.data?.message || loadError.message || "Could not load the member's savings and shares.",
          });
        }
      });
    return () => { active = false; };
  }, [form.memberId]);

  const eligibility = form.memberId && eligibilityResult?.memberId === Number(form.memberId) ? eligibilityResult : null;
  const loadingEligibility = Boolean(form.memberId) && !eligibility;
  const eligibleLimit = Number(eligibility?.data?.eligibleLimit) || 0;
  const requestedAmount = Number(form.amount) || 0;
  const overLimit = Boolean(eligibility?.data) && requestedAmount - eligibleLimit > 0.005;
  const guarantorsReady = Boolean(form.guarantor1Id && form.guarantor2Id && form.guarantor1Id !== form.guarantor2Id);
  const guarantorOptions = (otherId) => members.filter((member) => String(member.id) !== form.memberId && String(member.id) !== otherId);

  const totals = useMemo(() => {
    const principal = Number(form.amount) || 0;
    const months = Number(form.termMonths) || 0;
    const rate = Number(form.annualInterestRate) || 0;
    const payable = principal + principal * rate / 100 * months / 12;
    return { payable, installment: months > 0 ? payable / months : 0 };
  }, [form.amount, form.termMonths, form.annualInterestRate]);

  const emiPlans = useMemo(() => {
    const principal = Number(form.amount) || 0;
    const rate = Number(form.annualInterestRate) || 0;
    return principal > 0 ? [3, 6, 9, 12].map((months) => {
      const interest = principal * rate / 100 * months / 12;
      const total = principal + interest;
      return { months, interest, total, installment: total / months };
    }) : [];
  }, [form.amount, form.annualInterestRate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const loan = await createLoan({
        ...form,
        memberId: Number(form.memberId),
        guarantor1Id: Number(form.guarantor1Id),
        guarantor2Id: Number(form.guarantor2Id),
        amount: Number(form.amount),
        termMonths: Number(form.termMonths),
        annualInterestRate: Number(form.annualInterestRate),
      });
      setSuccess(`Application ${loan.loanNo} was saved and is awaiting approval.`);
      window.dispatchEvent(new Event("dataUpdated"));
      if (onSuccess) onSuccess();
    } catch (submitError) {
      setError(submitError.response?.data?.message || submitError.message || "Could not save the loan application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-4 font-sans">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</p>}
      {success && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{success}</p>}
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <section>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-bold text-slate-700">
              Member *
              <select required value={form.memberId} onChange={(event) => setForm((current) => ({
                ...current,
                memberId: event.target.value,
                guarantor1Id: current.guarantor1Id === event.target.value ? "" : current.guarantor1Id,
                guarantor2Id: current.guarantor2Id === event.target.value ? "" : current.guarantor2Id,
              }))} disabled={loadingMembers} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
                <option value="">{loadingMembers ? "Loading members…" : "Select member"}</option>
                {members.map((member) => <option key={member.id} value={member.id}>{member.fullName || `Member ${member.id}`} · {member.loginId || member.id}</option>)}
              </select>
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Guarantor 1 *
              <select required value={form.guarantor1Id} onChange={(event) => setForm((current) => ({ ...current, guarantor1Id: event.target.value }))} disabled={loadingMembers || !form.memberId} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
                <option value="">{form.memberId ? "Select guarantor" : "Select member first"}</option>
                {guarantorOptions(form.guarantor2Id).map((member) => <option key={member.id} value={member.id}>{member.fullName || `Member ${member.id}`} · {member.loginId || member.id}</option>)}
              </select>
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Guarantor 2 *
              <select required value={form.guarantor2Id} onChange={(event) => setForm((current) => ({ ...current, guarantor2Id: event.target.value }))} disabled={loadingMembers || !form.memberId} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
                <option value="">{form.memberId ? "Select guarantor" : "Select member first"}</option>
                {guarantorOptions(form.guarantor1Id).map((member) => <option key={member.id} value={member.id}>{member.fullName || `Member ${member.id}`} · {member.loginId || member.id}</option>)}
              </select>
            </label>
            {form.memberId && (
              <div className="space-y-3 rounded-lg border border-sky-200 bg-sky-50 p-4 text-xs sm:col-span-2 lg:col-span-3">
                {loadingEligibility ? (
                  <p className="m-0 text-slate-600">Loading member investment and loan history…</p>
                ) : eligibility?.error ? (
                  <p role="alert" className="m-0 text-red-800">{eligibility.error}</p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <div><span className="block text-sky-800">Total paid savings</span><strong className="text-base font-black text-[#102a43]">{money(eligibility.data.savingsTotal)}</strong></div>
                      <div><span className="block text-sky-800">Total share investment</span><strong className="text-base font-black text-[#102a43]">{money(eligibility.data.shareCapitalTotal)}</strong></div>
                      <div><span className="block text-sky-800">Monthly investment</span><strong className="text-base font-black text-[#102a43]">{money(eligibility.data.monthlyInvestment)}</strong></div>
                      <div><span className="block text-sky-800">Yearly investment{eligibility.data.investmentYear ? ` (${eligibility.data.investmentYear})` : ""}</span><strong className="text-base font-black text-[#102a43]">{money(eligibility.data.yearlyInvestment)}</strong></div>
                      <div><span className="block text-sky-800">Maximum loan allowed</span><strong className="text-base font-black text-teal-800">{money(eligibleLimit)}</strong></div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
                      <div className="rounded-lg border border-sky-100 bg-white p-3">
                        <strong className="block text-sky-900">Monthly savings history</strong>
                        {eligibility.data.savingsHistory?.length ? (
                          <div className="mt-2 max-h-44 overflow-y-auto">
                            {eligibility.data.savingsHistory.map((item) => (
                              <div key={item.id} className="flex items-center justify-between border-b border-slate-100 py-1.5 last:border-0">
                                <span className="text-slate-600">{item.month || "—"} {item.year || ""}<small className="ml-1 text-slate-400">({item.status || "—"})</small></span>
                                <strong className="text-slate-800">{money(item.amount)}</strong>
                              </div>
                            ))}
                          </div>
                        ) : <p className="mt-2 text-slate-500">No savings history.</p>}
                      </div>
                      <div className="rounded-lg border border-sky-100 bg-white p-3">
                        <strong className="block text-sky-900">Share investment history</strong>
                        {eligibility.data.shareHistory?.length ? (
                          <div className="mt-2 max-h-44 overflow-y-auto">
                            {eligibility.data.shareHistory.map((item) => (
                              <div key={item.id} className="flex items-center justify-between border-b border-slate-100 py-1.5 last:border-0">
                                <span className="text-slate-600">{item.numberOfShares || 0} shares · {item.applicationDate || "—"}<small className="ml-1 text-slate-400">({item.paymentStatus || item.status || "—"})</small></span>
                                <strong className="text-slate-800">{money(item.paymentAmount)}</strong>
                              </div>
                            ))}
                          </div>
                        ) : <p className="mt-2 text-slate-500">No share history.</p>}
                      </div>
                      <div className="rounded-lg border border-sky-100 bg-white p-3">
                        <strong className="block text-sky-900">Loan history</strong>
                        {eligibility.data.loanHistory?.length ? (
                          <div className="mt-2 max-h-44 overflow-y-auto">
                            {eligibility.data.loanHistory.map((item) => (
                              <div key={item.id} className="flex items-center justify-between border-b border-slate-100 py-1.5 last:border-0">
                                <span className="text-slate-600">{item.loanNo || `Loan ${item.id}`} · {item.status}<small className="block text-slate-400">{item.termMonths} months · Due {item.dueDate || "—"}</small></span>
                                <strong className="text-slate-800">{money(item.outstandingAmount)}</strong>
                              </div>
                            ))}
                          </div>
                        ) : <p className="mt-2 text-slate-500">No previous loan history.</p>}
                      </div>
                    </div>
                    <p className="m-0 text-[10px] leading-4 text-slate-600">The loan amount cannot be more than the member&apos;s paid savings plus share capital. The loan cannot be approved above this limit.</p>
                  </>
                )}
              </div>
            )}
            <label className="block text-xs font-bold text-slate-700">
              Loan principal (₹) *
              <input required type="number" min="1" max={eligibility?.data ? eligibleLimit || undefined : undefined} step="0.01" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} className={`mt-1 h-10 w-full rounded-lg border px-3 text-sm font-normal text-slate-800 ${overLimit ? "border-red-400 bg-red-50" : "border-slate-300"}`} />
              {overLimit && <span role="alert" className="mt-1 block text-[11px] font-semibold text-red-700">Amount is above the maximum of {money(eligibleLimit)} for this member.</span>}
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Repayment term (months) *
              <input required type="number" min="1" max="600" step="1" value={form.termMonths} onChange={(event) => setForm((current) => ({ ...current, termMonths: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-800" />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Annual simple interest (%)
              <input required type="number" min="0" max="100" step="0.01" value={form.annualInterestRate} onChange={(event) => setForm((current) => ({ ...current, annualInterestRate: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-800" />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Application date *
              <input required type="date" value={form.applicationDate} onChange={(event) => setForm((current) => ({ ...current, applicationDate: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-800" />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              First installment due *
              <input required type="date" min={form.applicationDate} value={form.dueDate} onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-800" />
            </label>
            <label className="block text-xs font-bold text-slate-700 sm:col-span-2 lg:col-span-3">
              Purpose / notes
              <textarea maxLength="500" value={form.purpose} onChange={(event) => setForm((current) => ({ ...current, purpose: event.target.value }))} rows="3" className="mt-1 min-h-20 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800" />
            </label>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 p-4 text-xs">
          <div><span className="block text-teal-800">Estimated total repayment</span><strong className="text-base font-black text-[#102a43]">{money(totals.payable)}</strong></div>
          <div><span className="block text-teal-800">Estimated monthly installment</span><strong className="text-base font-black text-[#102a43]">{money(totals.installment)}</strong></div>
          <p className="m-0 max-w-sm text-[10px] leading-4 text-slate-600">Estimate uses simple interest. The rate is 0% by default; confirm the loan terms with the member before approval.</p>
        </div>
        {emiPlans.length > 0 && (
          <section className="overflow-hidden rounded-lg border border-slate-200">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
              <strong className="text-xs text-slate-800">EMI plans</strong>
              <p className="mt-1 text-[10px] text-slate-500">Calculated from the requested principal and proposed annual interest rate.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-teal-700 text-white">
                  <tr><th className="p-3">EMI plan</th><th className="p-3">Interest ({Number(form.annualInterestRate) || 0}% p.a.)</th><th className="p-3">Savings</th><th className="p-3">Total</th><th className="p-3">Monthly EMI</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {emiPlans.map((plan) => (
                    <tr key={plan.months} className={Number(form.termMonths) === plan.months ? "bg-teal-50" : "hover:bg-slate-50"}>
                      <td className="p-3 font-bold">{money(plan.installment)} x {plan.months}m</td>
                      <td className="p-3">{plan.interest > 0 ? `${money(plan.interest)} (${Number(form.annualInterestRate) || 0}%)` : "No Cost"}</td>
                      <td className="p-3">{money(0)}</td>
                      <td className="p-3 font-bold">{money(plan.total)}</td>
                      <td className="p-3"><button type="button" onClick={() => setForm((current) => ({ ...current, termMonths: String(plan.months) }))} className="rounded-md border border-teal-300 px-2 py-1 text-[10px] font-bold text-teal-800">Use {plan.months} months</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button type="submit" disabled={submitting || loadingMembers || !members.length || loadingEligibility || Boolean(eligibility?.error) || eligibleLimit <= 0 || overLimit || !guarantorsReady} className="rounded-lg bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? "Saving application…" : "Submit loan application"}
          </button>
        </div>
      </form>
    </div>
  );
}