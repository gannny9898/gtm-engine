
import { useState } from "react";
import type { FormEvent } from "react";
import { emptyBusinessInput } from "../types/business";
import type { BusinessInput } from "../types/business";

interface BusinessFormProps {
  isSubmitting: boolean;
  onSubmit: (input: BusinessInput) => void;
}

function BusinessForm({ isSubmitting, onSubmit }: BusinessFormProps) {
  const [form, setForm] = useState<BusinessInput>(emptyBusinessInput);

  // Updates one field, e.g. updateField("problem", "...")
  function updateField(field: keyof BusinessInput, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <form className="card business-form" onSubmit={handleSubmit}>
      <h2>Basic Information</h2>

      <label>Business Name *</label>
      <input
        required
        value={form.businessName}
        onChange={(e) => updateField("businessName", e.target.value)}
        placeholder="Enter business name"
      />

      <label>Business Type</label>
      <select
        value={form.businessType}
        onChange={(e) => updateField("businessType", e.target.value)}
      >
        <option value="product">Product</option>
        <option value="service">Service</option>
        <option value="both">Both</option>
      </select>

      <label>Website</label>
      <input
        value={form.website}
        onChange={(e) => updateField("website", e.target.value)}
        placeholder="https://example.com"
      />

      <h2>Problem and Solution</h2>

      <label>What problem does your business solve? *</label>
      <textarea
        required
        value={form.problem}
        onChange={(e) => updateField("problem", e.target.value)}
        placeholder="Describe the problem..."
      />

      <label>How does your business solve it? *</label>
      <textarea
        required
        value={form.solution}
        onChange={(e) => updateField("solution", e.target.value)}
        placeholder="Describe your solution..."
      />

      <h2>Target Market</h2>

      <label>Target Geography *</label>
      <input
        required
        value={form.targetGeography}
        onChange={(e) => updateField("targetGeography", e.target.value)}
        placeholder="India, USA, Europe..."
      />

      <label>Business Model</label>
      <select
        value={form.businessModel}
        onChange={(e) => updateField("businessModel", e.target.value)}
      >
        <option value="B2B">B2B</option>
        <option value="B2C">B2C</option>
        <option value="B2B2C">B2B2C</option>
        <option value="Other">Other</option>
      </select>

      <label>Industries You Serve</label>
      <input
        value={form.industries}
        onChange={(e) => updateField("industries", e.target.value)}
        placeholder="Healthcare, Finance, Technology..."
      />

      <h2>Pricing and Customers</h2>

      <label>Average Deal Size / ACV</label>
      <input
        value={form.averageDealSize}
        onChange={(e) => updateField("averageDealSize", e.target.value)}
        placeholder="e.g. ₹2 lakh per year"
      />

      <label>Existing Customers</label>
      <textarea
        value={form.existingCustomers}
        onChange={(e) => updateField("existingCustomers", e.target.value)}
        placeholder="Describe your customers..."
      />

      <label>Competitors</label>
      <textarea
        value={form.competitors}
        onChange={(e) => updateField("competitors", e.target.value)}
        placeholder="List your competitors..."
      />

      <button type="submit" className="primary" disabled={isSubmitting}>
        {isSubmitting ? "Analysing..." : "Analyse My Business"}
      </button>
    </form>
  );
}

export default BusinessForm;
