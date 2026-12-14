import { useState, useEffect, useCallback } from "react";
import { FormField, SelectField, FormSection } from "./RegistrationFields";
import { completeMemberRegistration, validateDocumentFile } from "../../services/paymentService";
import { updateMember } from "../../services/memberService";
import { getRegistrationSettings, hydrateRegistrationSettings } from "../../services/settingsService";

const OCCUPATIONS = [
  "Farmer", "Student", "Unemployed", "Business Man", "Govt. Employee", "Private Employee"
];

const NOMINEE_RELATIONS = [
  "Father", "Mother", "Brother", "Sister", "Son", "Daughter", "Husband", "Wife", "Grandfather", "Grandmother", "Grandson", "Granddaughter", "Uncle", "Aunt"
];

const PAYMENT_STATUS_OPTIONS = ["Complete", "Pending", "Failed", "Partially Paid"];
const PAYMENT_MODES = ["Bank Transfer", "Monthly Fee", "UPI / Online", "Cash", "Cheque"];

const ID_DOCUMENT_OPTIONS = [
  "Aadhaar Card", "PAN Card", "Driving License", "Voter ID Card", "Passport", "Other Government ID"
];

const ADDRESS_DOCUMENT_OPTIONS = [
  "Electricity Bill", "Water Bill", "Aadhaar Card", "Driving License", "Voter ID Card", "Passport", "Bank Statement", "Other Address Proof"
];

function DocumentUpload({ id, label, file, error, onChange }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[10px] font-bold text-slate-700 uppercase mb-1">{label} *</label>
      <input
        id={id}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp"
        onChange={(event) => onChange(event.target.files[0] || null)}
        aria-invalid={Boolean(error)}
        className="max-w-xs text-xs text-slate-600 bg-white file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-teal-50 file:text-teal-700 file:font-semibold border border-slate-300 rounded p-1 cursor-pointer"
      />
      {file && <p className="text-slate-500 text-[10px] mt-0.5">{file.name}</p>}
      {error && <p className="text-red-500 text-[10px] mt-0.5">{error}</p>}
    </div>
  );
}

export default function RegistrationForm({ editingMember = null, onCancelEdit, onSuccess }) {
  const [registrationSettings, setRegistrationSettings] = useState(getRegistrationSettings);
  
  // Helper function to find fees for a specific member type
  const getFeesForType = useCallback((typeName, settingsObj = registrationSettings) => {
    if (settingsObj?.memberTypesWithFee && Array.isArray(settingsObj.memberTypesWithFee)) {
      const found = settingsObj.memberTypesWithFee.find(
        (t) => t.name.toLowerCase() === typeName.toLowerCase()
      );
      if (found) {
        return { regFee: found.regFee ?? 500, monthlyFee: found.monthlyFee ?? 1000 };
      }
    }
    return {
      regFee: settingsObj?.amount || settingsObj?.fee || 500,
      monthlyFee: settingsObj?.monthlyFee || 1000
    };
  }, [registrationSettings]);

  const initialMemberType = editingMember?.memberType || registrationSettings.memberTypes?.[0] || "General";
  const initialFees = getFeesForType(initialMemberType, registrationSettings);

  const [adminRegistrationFee, setAdminRegistrationFee] = useState(initialFees.regFee);
  const [monthlyContribution, setMonthlyContribution] = useState(initialFees.monthlyFee);

  const [bankAccounts, setBankAccounts] = useState(() => {
    const s = getRegistrationSettings();
    if (s?.bankAccounts && s.bankAccounts.length > 0) return s.bankAccounts;
    if (s?.bankAccount) return [s.bankAccount];
    return [
      { id: 1, bankName: "SBI", accountNumber: "123456789", accountType: "Current Account" },
      { id: 2, bankName: "HDFC Bank", accountNumber: "987654321", accountType: "Savings Account" }
    ];
  });

  const [form, setForm] = useState({
    personal: {
      fullName: editingMember?.fullName || editingMember?.user || "",
      fatherName: editingMember?.fatherName || "",
      dob: editingMember?.dob || "",
      gender: editingMember?.gender || "Male",
      occupation: editingMember?.occupation || OCCUPATIONS[0],
      memberType: initialMemberType,
      membershipYear: editingMember?.membershipYear || registrationSettings.years?.[0] || "",
      mobile: editingMember?.mobile || "",
      email: editingMember?.email || "",
      password: editingMember?.password || "", 
      paymentStatus: editingMember?.paymentStatus || PAYMENT_STATUS_OPTIONS[0],
      paymentMode: editingMember?.paymentMode || PAYMENT_MODES[0],
      transactionId: editingMember?.transactionId || "",
      sourceBank: editingMember?.sourceBank || "", 
      destinationBank: editingMember?.destinationBank || bankAccounts[0]?.bankName || "SBI", 
      nomineeName: editingMember?.nomineeName || "",
      nomineeRelationship: editingMember?.nomineeRelationship || NOMINEE_RELATIONS[0],
      nomineeMobile: editingMember?.nomineeMobile || "",
    },
    address: {
      street: editingMember?.street || editingMember?.address || "",
      country: "India",
      state: editingMember?.state || "",
      district: editingMember?.district || "",
      taluka: editingMember?.taluka || "",
      city: editingMember?.city || "",
      pincode: editingMember?.pincode || ""
    },
    witness1: {
      witnessName: editingMember?.witnessName || editingMember?.witness1Name || "",
      witnessMemberNo: editingMember?.witnessMemberNo || editingMember?.witness1MemberNo || "",
      witnessPhone: editingMember?.witnessPhone || editingMember?.witness1Phone || "",
      witnessEmail: editingMember?.witnessEmail || editingMember?.witness1Email || "",
      witnessIdProofType: editingMember?.witnessIdProofType || editingMember?.witness1IdType || editingMember?.witness1IdProofType || "",
    },
    witness2: {
      witnessName: editingMember?.witness2Name || editingMember?.witnessName2 || "",
      witnessMemberNo: editingMember?.witness2MemberNo || editingMember?.witnessMemberNo2 || "",
      witnessPhone: editingMember?.witness2Phone || editingMember?.witnessPhone2 || "",
      witnessEmail: editingMember?.witness2Email || editingMember?.witnessEmail2 || "",
      witnessIdProofType: editingMember?.witness2IdProofType || editingMember?.witnessIdProofType2 || "",
    }
  });

  useEffect(() => {
    hydrateRegistrationSettings();
    const handleSettingsUpdate = () => {
      const s = getRegistrationSettings();
      setRegistrationSettings(s);
      if (s?.bankAccounts && s.bankAccounts.length > 0) {
        setBankAccounts(s.bankAccounts);
      } else if (s?.bankAccount) {
        setBankAccounts([s.bankAccount]);
      }
      const fees = getFeesForType(form.personal.memberType, s);
      setAdminRegistrationFee(fees.regFee);
      setMonthlyContribution(fees.monthlyFee);
    };

    window.addEventListener("settingsUpdated", handleSettingsUpdate);
    return () => window.removeEventListener("settingsUpdated", handleSettingsUpdate);
  }, [form.personal.memberType, getFeesForType]);

  const [documentType, setDocumentType] = useState(editingMember?.documentType || "Aadhaar Card");
  const [documentFile, setDocumentFile] = useState(null);
  const [addressProofType, setAddressProofType] = useState("Electricity Bill");
  const [addressProofFile, setAddressProofFile] = useState(null);
  const [nomineeDocumentType, setNomineeDocumentType] = useState("Aadhaar Card");
  const [nomineeDocumentFile, setNomineeDocumentFile] = useState(null);
  const [nomineeAddressProofType, setNomineeAddressProofType] = useState("Electricity Bill");
  const [nomineeAddressProofFile, setNomineeAddressProofFile] = useState(null);
  const [witnessDocFile, setWitnessDocFile] = useState(null);
  const [witness2DocFile, setWitness2DocFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (section, field, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));

    if (section === "personal" && field === "memberType") {
      const fees = getFeesForType(value, registrationSettings);
      setAdminRegistrationFee(fees.regFee);
      setMonthlyContribution(fees.monthlyFee);
    }
  };

  const handlePincodeChange = async (pincodeValue) => {
    updateField("address", "pincode", pincodeValue);
    if (pincodeValue && pincodeValue.length === 6) {
      try {
        const response = await fetch(`https://api.postalpincode.in/pincode/${pincodeValue}`);
        const data = await response.json();
        if (data && data[0]?.Status === "Success") {
          const postOffice = data[0].PostOffice[0];
          updateField("address", "district", postOffice.District || "");
          updateField("address", "state", postOffice.State || "");
          updateField("address", "taluka", postOffice.Block || postOffice.Taluk || postOffice.Division || "");
        }
      } catch (error) {
        console.error("Error fetching location data:", error);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!form.personal.fullName) newErrors.fullName = "Full name required.";
    if (!form.personal.mobile) newErrors.mobile = "Mobile required.";
    if (!form.address.pincode) newErrors.pincode = "Pincode required.";
    if (!form.personal.nomineeName) newErrors.nomineeName = "Nominee required.";
    if (!editingMember && (!form.personal.password || form.personal.password.length < 8)) newErrors.password = "Min 8 chars required.";
    if (!editingMember && !documentFile) newErrors.document = "Document required.";
    if (!editingMember && !addressProofFile) newErrors.addressProofDocument = "Member address proof is required.";
    if (!editingMember && !nomineeDocumentFile) newErrors.nomineeDocument = "Nominee identity proof is required.";
    if (!editingMember && !nomineeAddressProofFile) newErrors.nomineeAddressProofDocument = "Nominee address proof is required.";

    const documentFiles = [
      { file: documentFile, label: "Member document", field: "document" },
      { file: addressProofFile, label: "Member address proof", field: "addressProofDocument" },
      { file: nomineeDocumentFile, label: "Nominee identity proof", field: "nomineeDocument" },
      { file: nomineeAddressProofFile, label: "Nominee address proof", field: "nomineeAddressProofDocument" },
      { file: witnessDocFile, label: "Witness 1 document", field: "witness1Document" },
      { file: witness2DocFile, label: "Witness 2 document", field: "witness2Document" },
    ];
    let totalDocumentBytes = 0;
    documentFiles.forEach(({ file, label, field }) => {
      if (!file) return;
      totalDocumentBytes += file.size;
      const fileError = validateDocumentFile(file, label);
      if (fileError) newErrors[field] = fileError;
    });
    if (totalDocumentBytes > 25 * 1024 * 1024) {
      newErrors.documentSize = "The combined documents exceed 25 MB. Reduce their size before submitting.";
    }
    
    if (form.personal.paymentStatus !== "Pending" && !form.personal.destinationBank) {
      newErrors.destinationBank = "Receiving bank required.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSubmissionError("");
    setIsSubmitting(true);

    try {
      if (editingMember) {
        const isPending = form.personal.paymentStatus === "Pending";
        const updatePayload = {
          ...form.personal,
          ...(isPending ? { paymentMode: "", destinationBank: "" } : {}),
          ...form.address,
          witnessName: form.witness1.witnessName,
          witnessMemberNo: form.witness1.witnessMemberNo,
          witnessPhone: form.witness1.witnessPhone,
          witnessEmail: form.witness1.witnessEmail,
          witnessIdProofType: form.witness1.witnessIdProofType,
          witness2Name: form.witness2.witnessName,
          witness2MemberNo: form.witness2.witnessMemberNo,
          witness2Phone: form.witness2.witnessPhone,
          witness2Email: form.witness2.witnessEmail,
          witness2IdProofType: form.witness2.witnessIdProofType,
          documentType,
          registrationFee: adminRegistrationFee,
          monthlyFee: monthlyContribution,
        };
        await updateMember(editingMember.id, updatePayload);
        window.dispatchEvent(new Event("dataUpdated"));
        if (onSuccess) onSuccess();
      } else {
        const formData = new FormData();
        const isPending = form.personal.paymentStatus === "Pending";
        Object.entries(form.personal).forEach(([key, val]) => {
          if (!(isPending && (key === "paymentMode" || key === "destinationBank"))) {
            formData.append(key, val);
          }
        });
        if (isPending) {
          formData.append("paymentMode", "");
          formData.append("destinationBank", "");
        }
        Object.entries(form.address).forEach(([key, val]) => formData.append(key, val));
        
        Object.entries(form.witness1).forEach(([key, val]) => formData.append(key, val));
        Object.entries(form.witness2).forEach(([key, val]) => formData.append("2" + key, val));

        formData.append("registrationFee", adminRegistrationFee);
        formData.append("monthlyFee", monthlyContribution);
        formData.append("documentType", documentType);
        formData.append("addressProofType", addressProofType);
        formData.append("nomineeDocumentType", nomineeDocumentType);
        formData.append("nomineeAddressProofType", nomineeAddressProofType);
        formData.append("joiningDate", new Date().toISOString().slice(0, 10));
        if (!isPending) formData.append("destinationBank", form.personal.destinationBank);
        formData.append("sourceBank", form.personal.sourceBank);

        if (documentFile) formData.append("document", documentFile);
        if (addressProofFile) formData.append("addressProofDocument", addressProofFile);
        if (nomineeDocumentFile) formData.append("nomineeDocument", nomineeDocumentFile);
        if (nomineeAddressProofFile) formData.append("nomineeAddressProofDocument", nomineeAddressProofFile);
        if (witnessDocFile) formData.append("witnessDocument", witnessDocFile);
        if (witness2DocFile) formData.append("witness2Document", witness2DocFile);

        await completeMemberRegistration(formData);
        setIsSubmitted(true);
      }
      window.dispatchEvent(new Event("dataUpdated"));
    } catch (error) {
      setSubmissionError(error.message || "Operation failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const memberTypeOptions = registrationSettings.memberTypesWithFee 
    ? registrationSettings.memberTypesWithFee.map(t => t.name)
    : registrationSettings.memberTypes || ["General", "Lifetime", "Honorary", "Founder"];

  return (
    <div className="registration-form-content max-w-[1300px] mx-auto font-sans text-xs">
      {isSubmitted && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 font-bold flex items-center justify-between">
          <span>✓ Member registration with dual witness completed successfully!</span>
          <button type="button" onClick={() => setIsSubmitted(false)} className="underline text-emerald-700 cursor-pointer">Register Another</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {editingMember && (
          <div className="flex justify-between items-center bg-slate-100 border border-slate-200 p-3 rounded-xl mb-3">
            <div>
              <h3 className="text-slate-900 font-bold text-sm">
                ✏️ Editing Member: {editingMember.fullName || editingMember.user}
              </h3>
              <p className="text-slate-600 text-[11px]">Update member particulars and witness details below.</p>
            </div>
            {onCancelEdit && (
              <button type="button" onClick={onCancelEdit} className="px-3 py-1 bg-white hover:bg-slate-200 text-slate-700 font-bold rounded-lg border border-slate-300 cursor-pointer">
                Cancel Edit
              </button>
            )}
          </div>
        )}

        {/* Section 1: Personal Details */}
        <FormSection id="personal-details" number="1" title="Member Personal Details" active={true}>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <FormField id="fullName" label="Full Name *" value={form.personal.fullName} onChange={(val) => updateField("personal", "fullName", val)} error={errors.fullName} placeholder="Full name" required />
            <FormField id="fatherName" label="Father's Name" value={form.personal.fatherName} onChange={(val) => updateField("personal", "fatherName", val)} placeholder="Father's name" />
            <FormField id="dob" label="DOB" type="date" value={form.personal.dob} onChange={(val) => updateField("personal", "dob", val)} />
            <SelectField id="gender" label="Gender" value={form.personal.gender} onChange={(val) => updateField("personal", "gender", val)} options={["Male", "Female", "Other"]} />
            <SelectField id="occupation" label="Occupation *" value={form.personal.occupation} onChange={(val) => updateField("personal", "occupation", val)} options={OCCUPATIONS} required />
            
            <SelectField 
              id="memberType" 
              label="Member Type *" 
              value={form.personal.memberType} 
              onChange={(val) => updateField("personal", "memberType", val)} 
              options={memberTypeOptions} 
              required 
            />

            <SelectField id="membershipYear" label="Year" value={form.personal.membershipYear} onChange={(val) => updateField("personal", "membershipYear", val)} options={registrationSettings.years || ["2026"]} required />
            <FormField id="mobile" label="Mobile *" value={form.personal.mobile} onChange={(val) => updateField("personal", "mobile", val)} error={errors.mobile} placeholder="10-digit mobile" required />
            <FormField id="email" label="Email" type="email" value={form.personal.email} onChange={(val) => updateField("personal", "email", val)} placeholder="Email" />
            <FormField id="nomineeName" label="Nominee Name *" value={form.personal.nomineeName} onChange={(val) => updateField("personal", "nomineeName", val)} error={errors.nomineeName} placeholder="Nominee name" required />
            <SelectField id="nomineeRelationship" label="Relationship *" value={form.personal.nomineeRelationship} onChange={(val) => updateField("personal", "nomineeRelationship", val)} options={NOMINEE_RELATIONS} required />
            <FormField id="nomineeMobile" label="Nominee Mobile" value={form.personal.nomineeMobile} onChange={(val) => updateField("personal", "nomineeMobile", val)} placeholder="Nominee mobile" required />
            {!editingMember && (
              <FormField id="password" label="Password *" type="password" value={form.personal.password} onChange={(val) => updateField("personal", "password", val)} error={errors.password} placeholder="Min 8 chars" required />
            )}

            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 flex flex-col justify-center">
              <span className="text-[9px] font-bold text-emerald-700 uppercase">Monthly Contribution</span>
              <span className="text-sm font-extrabold text-emerald-900">₹{monthlyContribution}</span>
            </div>
          </div>
        </FormSection>

        {/* Section 2: Address & Document */}
        <FormSection id="residential-address" number="2" title="Address & Document Verification" active={true}>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <FormField id="pincode" label="Pincode *" maxLength="6" value={form.address.pincode} onChange={(val) => handlePincodeChange(val)} error={errors.pincode} placeholder="PIN" />
            <FormField id="district" label="District" value={form.address.district} onChange={(val) => updateField("address", "district", val)} placeholder="Auto" />
            <FormField id="taluka" label="Taluka" value={form.address.taluka} onChange={(val) => updateField("address", "taluka", val)} placeholder="Auto" />
            <FormField id="state" label="State" value={form.address.state} onChange={(val) => updateField("address", "state", val)} placeholder="Auto" />
            <FormField id="city" label="City" value={form.address.city} onChange={(val) => updateField("address", "city", val)} placeholder="City" />
            <FormField id="street" label="Street" value={form.address.street} onChange={(val) => updateField("address", "street", val)} placeholder="Street" />
          </div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <SelectField id="document-type" label="ID Proof Type *" value={documentType} onChange={(val) => setDocumentType(val)} options={ID_DOCUMENT_OPTIONS} required />
            {!editingMember && (
              <DocumentUpload
                id="verification-doc"
                label={`Upload ${documentType}`}
                file={documentFile}
                error={errors.document}
                onChange={(file) => {
                  setDocumentFile(file);
                  setErrors((previous) => ({ ...previous, document: null, documentSize: null }));
                }}
              />
            )}
          </div>
          {!editingMember && (
            <div className="mt-4 border-t border-slate-200 pt-3">
              <h3 className="text-[11px] font-extrabold text-teal-800 uppercase mb-2">Member and Nominee Proof Documents</h3>
              <p className="text-slate-500 text-[11px] mb-3">Upload one identity proof and one address proof for both the member and nominee. Accepted files: PDF, JPG, PNG, or WEBP; maximum 10 MB per file.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <SelectField id="address-proof-type" label="Member Address Proof Type *" value={addressProofType} onChange={setAddressProofType} options={ADDRESS_DOCUMENT_OPTIONS} required />
                <DocumentUpload
                  id="member-address-proof"
                  label={`Upload ${addressProofType}`}
                  file={addressProofFile}
                  error={errors.addressProofDocument}
                  onChange={(file) => {
                    setAddressProofFile(file);
                    setErrors((previous) => ({ ...previous, addressProofDocument: null, documentSize: null }));
                  }}
                />
                <SelectField id="nominee-document-type" label="Nominee ID Proof Type *" value={nomineeDocumentType} onChange={setNomineeDocumentType} options={ID_DOCUMENT_OPTIONS} required />
                <DocumentUpload
                  id="nominee-identity-proof"
                  label={`Upload Nominee ${nomineeDocumentType}`}
                  file={nomineeDocumentFile}
                  error={errors.nomineeDocument}
                  onChange={(file) => {
                    setNomineeDocumentFile(file);
                    setErrors((previous) => ({ ...previous, nomineeDocument: null, documentSize: null }));
                  }}
                />
                <SelectField id="nominee-address-proof-type" label="Nominee Address Proof Type *" value={nomineeAddressProofType} onChange={setNomineeAddressProofType} options={ADDRESS_DOCUMENT_OPTIONS} required />
                <DocumentUpload
                  id="nominee-address-proof"
                  label={`Upload Nominee ${nomineeAddressProofType}`}
                  file={nomineeAddressProofFile}
                  error={errors.nomineeAddressProofDocument}
                  onChange={(file) => {
                    setNomineeAddressProofFile(file);
                    setErrors((previous) => ({ ...previous, nomineeAddressProofDocument: null, documentSize: null }));
                  }}
                />
              </div>
              {errors.documentSize && <p className="text-red-500 text-[10px] mt-2">{errors.documentSize}</p>}
            </div>
          )}
        </FormSection>

        {/* Section 3: Dual Witness Verification & Payment Details */}
        <FormSection id="witness-details" number="3" title="Dual Witness Verification & Payment Details" active={true}>

          {/* Witness 1 */}
          <div className="mb-4 pb-3 border-b border-slate-200">
            <h4 className="text-xs font-bold text-teal-800 uppercase mb-2">👤 Witness 1 Details</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              <FormField id="witnessName" label="Witness 1 Name (Optional)" value={form.witness1.witnessName} onChange={(val) => updateField("witness1", "witnessName", val)} error={errors.witness1Name} placeholder="Name" />
              <FormField id="witnessMemberNo" label="Witness 1 Member No (Optional)" value={form.witness1.witnessMemberNo} onChange={(val) => updateField("witness1", "witnessMemberNo", val)} error={errors.witness1MemberNo} placeholder="ID" />
              <FormField id="witnessPhone" label="Witness 1 Phone (Optional)" value={form.witness1.witnessPhone} onChange={(val) => updateField("witness1", "witnessPhone", val)} placeholder="Phone" />
              <FormField id="witnessEmail" label="Witness 1 Email" type="email" value={form.witness1.witnessEmail} onChange={(val) => updateField("witness1", "witnessEmail", val)} placeholder="Email" />
              <SelectField id="witnessIdProofType" label="Witness 1 ID Type (Optional)" value={form.witness1.witnessIdProofType} onChange={(val) => updateField("witness1", "witnessIdProofType", val)} options={["", ...ID_DOCUMENT_OPTIONS]} />
            </div>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
              <div>
                <label htmlFor="witness1-doc" className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Upload Witness 1 ID (PDF/Image)</label>
                <input
                  id="witness1-doc" 
                  type="file" 
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => {
                    setWitnessDocFile(e.target.files[0] || null);
                    setErrors((previous) => ({ ...previous, witness1Document: null, documentSize: null }));
                  }}
                  className="max-w-xs text-xs text-slate-600 bg-white file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-teal-50 file:text-teal-700 file:font-semibold border border-slate-300 rounded p-1 cursor-pointer" 
                />
                {errors.witness1Document && <p className="text-red-500 text-[10px] mt-0.5">{errors.witness1Document}</p>}
              </div>
            </div>
          </div>

          {/* Witness 2 */}
          <div className="mb-4 pb-3 border-b border-slate-200">
            <h4 className="text-xs font-bold text-teal-800 uppercase mb-2">👤 Witness 2 Details</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              <FormField id="witness2Name" label="Witness 2 Name (Optional)" value={form.witness2.witnessName} onChange={(val) => updateField("witness2", "witnessName", val)} error={errors.witness2Name} placeholder="Name" />
              <FormField id="witness2MemberNo" label="Witness 2 Member No (Optional)" value={form.witness2.witnessMemberNo} onChange={(val) => updateField("witness2", "witnessMemberNo", val)} error={errors.witness2MemberNo} placeholder="ID" />
              <FormField id="witness2Phone" label="Witness 2 Phone (Optional)" value={form.witness2.witnessPhone} onChange={(val) => updateField("witness2", "witnessPhone", val)} placeholder="Phone" />
              <FormField id="witness2Email" label="Witness 2 Email" type="email" value={form.witness2.witnessEmail} onChange={(val) => updateField("witness2", "witnessEmail", val)} placeholder="Email" />
              <SelectField id="witness2IdProofType" label="Witness 2 ID Type (Optional)" value={form.witness2.witnessIdProofType} onChange={(val) => updateField("witness2", "witnessIdProofType", val)} options={["", ...ID_DOCUMENT_OPTIONS]} />
            </div>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
              <div>
                <label htmlFor="witness2-doc" className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Upload Witness 2 ID (PDF/Image)</label>
                <input
                  id="witness2-doc" 
                  type="file" 
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => {
                    setWitness2DocFile(e.target.files[0] || null);
                    setErrors((previous) => ({ ...previous, witness2Document: null, documentSize: null }));
                  }}
                  className="max-w-xs text-xs text-slate-600 bg-white file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-teal-50 file:text-teal-700 file:font-semibold border border-slate-300 rounded p-1 cursor-pointer" 
                />
                {errors.witness2Document && <p className="text-red-500 text-[10px] mt-0.5">{errors.witness2Document}</p>}
              </div>
            </div>
          </div>

          {/* PAYMENT & BANK ROUTING SECTION */}
          <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <span className="text-[11px] font-extrabold text-teal-700 uppercase tracking-wider">🏦 Fund Routing &amp; Payment Details</span>
              <span className="text-[10px] font-bold text-slate-500">Linked to Settings</span>
            </div>

            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${form.personal.paymentStatus === "Pending" ? "md:grid-cols-2" : "md:grid-cols-4"}`}>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex flex-col justify-center">
                <span className="text-[9px] font-bold text-blue-700 uppercase">Registration Fee</span>
                <span className="text-sm font-extrabold text-blue-900">₹{adminRegistrationFee}</span>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-700 uppercase block mb-1">2. Payment Status *</label>
                <select
                  value={form.personal.paymentStatus}
                  onChange={(e) => updateField("personal", "paymentStatus", e.target.value)}
                  className="w-full h-9 px-2 border border-slate-300 rounded text-xs outline-none focus:border-teal-600 bg-white font-bold text-slate-800"
                  required
                >
                  {PAYMENT_STATUS_OPTIONS.map((status, idx) => (
                    <option key={idx} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              {form.personal.paymentStatus !== "Pending" && (
                <>
                  <div>
                    <label className="text-[10px] font-bold text-slate-700 uppercase block mb-1">3. Payment Mode *</label>
                    <select
                      value={form.personal.paymentMode}
                      onChange={(e) => updateField("personal", "paymentMode", e.target.value)}
                      className="w-full h-9 px-2 border border-slate-300 rounded text-xs outline-none focus:border-teal-600 bg-white font-bold text-slate-800"
                      required
                    >
                      {PAYMENT_MODES.map((mode, idx) => (
                        <option key={idx} value={mode}>{mode}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-700 uppercase block mb-1">4. Receiver Bank *</label>
                    <select
                      value={form.personal.destinationBank}
                      onChange={(e) => updateField("personal", "destinationBank", e.target.value)}
                      className="w-full h-9 px-2 border border-slate-300 rounded text-xs outline-none focus:border-teal-600 bg-white font-bold text-slate-800"
                      required
                    >
                      <option value="">-- Choose Bank --</option>
                      {bankAccounts.map((acc, idx) => (
                        <option key={acc.id || idx} value={acc.bankName || acc}>
                          {acc.bankName ? `${acc.bankName} (${acc.accountType || "Account"} - ${acc.accountNumber})` : acc}
                        </option>
                      ))}
                    </select>
                    {errors.destinationBank && <p className="text-red-500 text-[10px] mt-0.5">{errors.destinationBank}</p>}
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Payer's Bank (Source From)</label>
                <input
                  type="text"
                  value={form.personal.sourceBank}
                  onChange={(e) => updateField("personal", "sourceBank", e.target.value)}
                  placeholder="e.g. HDFC / SBI / GPay / PhonePe"
                  className="w-full h-8 px-2 border border-slate-300 rounded text-xs outline-none focus:border-teal-600 bg-white text-slate-800"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Transaction ID / UTR</label>
                <input
                  type="text"
                  value={form.personal.transactionId}
                  onChange={(e) => updateField("personal", "transactionId", e.target.value)}
                  placeholder="Enter Bank UTR / Transaction Reference"
                  className="w-full h-8 px-2 border border-slate-300 rounded text-xs outline-none focus:border-teal-600 bg-white text-slate-800"
                />
              </div>
            </div>
          </div>

          {submissionError && (
            <div role="alert" className="mt-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md p-2">{submissionError}</div>
          )}

          <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-slate-200">
            {editingMember && onCancelEdit && (
              <button type="button" onClick={onCancelEdit} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">
                Cancel
              </button>
            )}
            <button type="submit" disabled={isSubmitting} className="bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold px-5 py-2 rounded-xl text-xs transition cursor-pointer shadow-sm">
              {isSubmitting ? "Saving..." : editingMember ? "Update Member" : "Submit Registration"}
            </button>
          </div>
        </FormSection>
      </form>
    </div>
  );
}
