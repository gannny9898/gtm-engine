
import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "./supabaseClient";
import { mockIcps } from "./data/mockIcps";
import { mockProspects } from "./data/mockProspects";

function App() {
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("service");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [targetGeography, setTargetGeography] = useState("");
  const [businessModel, setBusinessModel] = useState("B2B");
  const [averageDealSize, setAverageDealSize] = useState("");
  const [industries, setIndustries] = useState("");
  const [website, setWebsite] = useState("");
  const [existingCustomers, setExistingCustomers] = useState("");
  const [competitors, setCompetitors] = useState("");

  const [analysis, setAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [selectedIcps, setSelectedIcps] = useState<string[]>([]);
  const [approvedIcps, setApprovedIcps] = useState<string[]>([]);

  // Submit business information
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setIsAnalyzing(true);
    setAnalysis(null);

    try {
      // Save business information in Supabase
      const { error: saveError } = await supabase
        .from("businesses")
        .insert([
          {
            business_name: businessName,
            business_type: businessType,
            problem,
            solution,
            target_geography: targetGeography,
            business_model: businessModel,
            average_deal_size: averageDealSize,
            industries,
            website,
            existing_customers: existingCustomers,
            competitors,
          },
        ]);

      if (saveError) {
        throw new Error("Database error: " + saveError.message);
      }

      // Send business information to AI backend
      const { data, error: aiError } = await supabase.functions.invoke(
        "analyze-business",
        {
          body: {
            businessName,
            businessType,
            problem,
            solution,
            targetGeography,
            businessModel,
            averageDealSize,
            industries,
            website,
            existingCustomers,
            competitors,
          },
        }
      );

      if (aiError) {
        throw new Error(aiError.message);
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setAnalysis(data.analysis);

      alert("Business saved and AI analysis completed!");
    } catch (error) {
      console.error("Error:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  // Select or deselect an ICP
  function toggleIcp(id: string) {
    setSelectedIcps((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );

    // Remove approval if the user changes their selection
    setApprovedIcps([]);
  }

  // Approve selected ICPs
  function approveIcps() {
    if (selectedIcps.length === 0) {
      alert("Please select at least one ICP.");
      return;
    }

    setApprovedIcps(selectedIcps);
    alert("Your ICPs have been approved!");
  }

  return (
    <div>
      <h1>GTM Engine</h1>
      <p>Discover your ideal customers using AI.</p>

      {/* Business Information Form */}
      <form onSubmit={handleSubmit}>
        <h2>Basic Information</h2>

        <label>Business Name *</label>
        <input
          required
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="Enter business name"
        />

        <label>Business Type</label>
        <select
          value={businessType}
          onChange={(e) => setBusinessType(e.target.value)}
        >
          <option value="product">Product</option>
          <option value="service">Service</option>
          <option value="both">Both</option>
        </select>

        <label>Website</label>
        <input
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="https://example.com"
        />

        <h2>Problem and Solution</h2>

        <label>What problem does your business solve? *</label>
        <textarea
          required
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          placeholder="Describe the problem..."
        />

        <label>How does your business solve it? *</label>
        <textarea
          required
          value={solution}
          onChange={(e) => setSolution(e.target.value)}
          placeholder="Describe your solution..."
        />

        <h2>Target Market</h2>

        <label>Target Geography *</label>
        <input
          required
          value={targetGeography}
          onChange={(e) => setTargetGeography(e.target.value)}
          placeholder="India, USA, Europe..."
        />

        <label>Business Model</label>
        <select
          value={businessModel}
          onChange={(e) => setBusinessModel(e.target.value)}
        >
          <option value="B2B">B2B</option>
          <option value="B2C">B2C</option>
          <option value="B2B2C">B2B2C</option>
          <option value="Other">Other</option>
        </select>

        <label>Industries You Serve</label>
        <input
          value={industries}
          onChange={(e) => setIndustries(e.target.value)}
          placeholder="Healthcare, Finance, Technology..."
        />

        <h2>Pricing and Customers</h2>

        <label>Average Deal Size / ACV</label>
        <input
          value={averageDealSize}
          onChange={(e) => setAverageDealSize(e.target.value)}
          placeholder="e.g. ₹2 lakh per year"
        />

        <label>Existing Customers</label>
        <textarea
          value={existingCustomers}
          onChange={(e) => setExistingCustomers(e.target.value)}
          placeholder="Describe your customers..."
        />

        <label>Competitors</label>
        <textarea
          value={competitors}
          onChange={(e) => setCompetitors(e.target.value)}
          placeholder="List your competitors..."
        />

        <button type="submit" disabled={isAnalyzing}>
          {isAnalyzing ? "Analysing..." : "Analyse My Business"}
        </button>
      </form>

      {isAnalyzing && (
        <h2>AI is analysing your business...</h2>
      )}

      {/* AI Business Analysis */}
      {analysis && (
        <div>
          <h2>AI Business Analysis</h2>

          <h3>Business Summary</h3>
          <p>{analysis.business_summary}</p>

          <h3>Core Offering</h3>
          <p>{analysis.offering}</p>

          <h3>Problems Solved</h3>
          <ul>
            {analysis.problems_solved?.map((item: string, index: number) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Potential Customer Categories</h3>
          <ul>
            {analysis.customer_categories?.map((item: string, index: number) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Industries</h3>
          <ul>
            {analysis.industries?.map((item: string, index: number) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Buyer Personas</h3>
          <ul>
            {analysis.buyer_personas?.map((item: string, index: number) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Buying Signals</h3>
          <ul>
            {analysis.buying_signals?.map((item: string, index: number) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Assumptions</h3>
          <ul>
            {analysis.assumptions?.map((item: string, index: number) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Missing Information</h3>
          <ul>
            {analysis.missing_information?.map((item: string, index: number) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Confidence Score</h3>
          <p>{analysis.confidence_score}/100</p>
          <p>{analysis.confidence_reason}</p>
        </div>
      )}

      {/* ICP Generation Section */}
      <section style={{ marginTop: "40px" }}>
        <h2>Generated ICP Hypotheses</h2>
        <p>Explore potential customer segments for your business.</p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "20px",
          }}
        >
          {mockIcps.map((icp) => (
            <div
              key={icp.id}
              style={{
                border: selectedIcps.includes(icp.id)
                  ? "2px solid green"
                  : "1px solid #ddd",
                borderRadius: "12px",
                padding: "20px",
              }}
            >
              <h3>{icp.name}</h3>
              <p>{icp.description}</p>

              <h4>Confidence: {icp.confidenceScore}%</h4>

              <p>
                <strong>Industry:</strong> {icp.industry.join(", ")}
              </p>

              <p>
                <strong>Company Size:</strong> {icp.companySize}
              </p>

              <p>
                <strong>Geography:</strong> {icp.geography.join(", ")}
              </p>

              <h4>Buyer Personas</h4>
              <ul>
                {icp.buyerPersonas.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <h4>Pain Points</h4>
              <ul>
                {icp.painPoints.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <h4>Buying Signals</h4>
              <ul>
                {icp.buyingSignals.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <h4>Why this ICP?</h4>
              <p>{icp.reasoning}</p>

              <button
                type="button"
                onClick={() => toggleIcp(icp.id)}
              >
                {selectedIcps.includes(icp.id)
                  ? "Deselect ICP"
                  : "Select ICP"}
              </button>
            </div>
          ))}
        </div>

        <div style={{ marginTop: "20px" }}>
          <p>Selected ICPs: {selectedIcps.length}</p>

          <button type="button" onClick={approveIcps}>
            Approve Selected ICPs
          </button>
        </div>
      </section>

      {/* Approved ICPs */}
      {approvedIcps.length > 0 && (
        <section style={{ marginTop: "30px" }}>
          <h2>Approved ICPs</h2>

          {mockIcps
            .filter((icp) => approvedIcps.includes(icp.id))
            .map((icp) => (
              <p key={icp.id}>{icp.name}</p>
            ))}
        </section>
      )}

{/* Prospect Discovery Section */}
<section style={{ marginTop: "40px" }}>
  <h2>Prospect Discovery</h2>
  <p>Discover companies and decision-makers matching your ICPs.</p>

  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
      gap: "20px"
    }}
  >
    {mockProspects
      .filter((prospect) =>
        approvedIcps.includes(prospect.matchedIcpId)
      )
      .map((prospect) => (
        <div
          key={prospect.id}
          style={{
            border: "1px solid #ddd",
            borderRadius: "12px",
            padding: "20px"
          }}
        >
          <h3>{prospect.companyName}</h3>

          <p>{prospect.industry}</p>
          <p><strong>Website:</strong> {prospect.website}</p>
          <p><strong>Employees:</strong> {prospect.employeeCount ?? "Unknown"}</p>
          <p><strong>Location:</strong> {prospect.location}</p>

          <hr />

          <h4>Decision Maker</h4>
          <p>{prospect.contactName}</p>
          <p>{prospect.jobTitle}</p>
          <p>{prospect.email ?? "Email unavailable"}</p>

          <h4>ICP Match Score</h4>
          <h2>{prospect.matchScore}%</h2>

          <h4>Why this prospect matches</h4>
          <ul>
            {prospect.matchReason.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>

          <p><strong>Source:</strong> {prospect.source}</p>
        </div>
      ))}
  </div>
</section>

    </div>
  );
}

export default App;
