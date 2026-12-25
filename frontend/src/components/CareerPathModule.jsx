import React, { useState } from 'react';
import api from '../api';
import { PageHead } from './AppShell.jsx';
import { Notice, Spinner } from '../ui/index.jsx';

const FIELDS = ['Engineering', 'Commerce', 'Science', 'Arts', 'Management', 'Law', 'Medicine', 'Architecture', 'Business Administration', 'Computer Science', 'Data Science', 'Artificial Intelligence'];
const COUNTRIES = ['India', 'USA', 'UK', 'Canada', 'Australia', 'Germany', 'Netherlands', 'Singapore', 'Japan', 'France', 'Switzerland', 'Sweden'];

const show = value => (value && typeof value === 'object' ? Object.values(value).join(', ') : String(value));

const Facts = ({ data = {}, rows }) => (
    <dl className="facts">
        {rows.filter(([key]) => data[key]).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{show(data[key])}</dd></div>)}
    </dl>
);

const Cards = ({ title, items, name, rows }) => items?.length > 0 && (
    <section className="stack">
        <h2>{title}</h2>
        <div className="grid-2">{items.map((item, i) => <article key={i} className="card"><h3>{item[name]}</h3><Facts data={item} rows={rows} /></article>)}</div>
    </section>
);

const Panel = ({ title, data, rows }) => data && <section className="card"><h2>{title}</h2><Facts data={data} rows={rows} /></section>;

const CareerPathModule = () => {
    const [form, setForm] = useState({ field: '', cgpa: '', preferredCountry: '' });
    const [plan, setPlan] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const onChange = e => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async e => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setPlan(null);
        try {
            const { data } = await api.post('/career-path/recommendations', { ...form, cgpa: parseFloat(form.cgpa) });
            setPlan(data.data);
        } catch (err) {
            console.error('Error fetching recommendations:', err);
            setError('Your plan could not be created. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <PageHead title="Career path">Plan higher studies: programmes, universities, exams, costs and scholarships.</PageHead>
            <form className="card stack" onSubmit={submit}>
                <div className="form-grid">
                    <div className="field"><label htmlFor="field">Field of study</label><select id="field" name="field" className="input" required value={form.field} onChange={onChange}><option value="">Choose a field</option>{FIELDS.map(f => <option key={f}>{f}</option>)}</select></div>
                    <div className="field"><label htmlFor="cgpa">CGPA (out of 10)</label><input id="cgpa" name="cgpa" className="input" type="number" min="0" max="10" step="0.01" required value={form.cgpa} onChange={onChange} /></div>
                    <div className="field"><label htmlFor="preferredCountry">Country</label><select id="preferredCountry" name="preferredCountry" className="input" required value={form.preferredCountry} onChange={onChange}><option value="">Choose a country</option>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select></div>
                </div>
                <div className="row"><button className="btn btn-primary btn-lg" disabled={loading}>{loading ? <><Spinner /> Building your plan…</> : 'Build my plan'}</button>{loading && <span className="hint">This usually takes 10 to 20 seconds.</span>}</div>
                {error && <Notice bad>{error}</Notice>}
            </form>
            {plan && (
                <div className="stack" style={{ gap: '2.25rem' }} aria-live="polite">
                    <section className="stack-sm">
                        <h2>{plan.field} in {plan.preferredCountry}</h2>
                        {plan.personalAnalysis && <p>{show(plan.personalAnalysis)}</p>}
                        <p className="hint">Written by AI. Confirm fees, deadlines and entry requirements on official websites.</p>
                    </section>
                    <Panel title="Your eligibility" data={plan.eligibilityAssessment} rows={[['overallEligibility', 'Overall'], ['strengths', 'Strengths'], ['challenges', 'Challenges'], ['recommendations', 'Improve your chances'], ['alternativeOptions', 'Alternatives']]} />
                    {plan.roadmap?.length > 0 && (
                        <section className="card stack">
                            <h2>Your roadmap</h2>
                            <ol className="steps">
                                {plan.roadmap.map((s, i) => (
                                    <li key={i}><span>{i + 1}</span><div><h3>{s.title}</h3><p className="muted">{s.duration}</p><p>{s.description}</p>{s.resources && <p className="muted">Resources: {show(s.resources)}</p>}</div></li>
                                ))}
                            </ol>
                        </section>
                    )}
                    <Cards title="Programmes" items={plan.programs} name="name" rows={[['duration', 'Duration'], ['description', 'Covers']]} />
                    <Cards title="Universities" items={plan.topUniversities} name="name" rows={[['ranking', 'Ranking'], ['admissionRate', 'Admission rate'], ['tuitionFee', 'Tuition a year'], ['requiredCGPA', 'Minimum CGPA'], ['specialization', 'Known for']]} />
                    <Cards title="Entrance exams" items={plan.requiredExams} name="examName" rows={[['importance', 'Importance'], ['preparationTime', 'Preparation'], ['averageScore', 'Target score'], ['cost', 'Fee'], ['description', 'Tests']]} />
                    <Cards title="Scholarships" items={plan.scholarships} name="name" rows={[['provider', 'Provider'], ['coverage', 'Covers'], ['eligibility', 'Eligibility'], ['deadline', 'Deadline'], ['website', 'How to apply']]} />
                    <Cards title="Careers" items={plan.careerProspects} name="position" rows={[['averageSalary', 'Salary'], ['companies', 'Employers'], ['growth', 'Growth'], ['description', 'The work']]} />
                    <div className="grid-2">
                        <Panel title="Costs" data={plan.estimatedCosts} rows={[['tuitionPerYear', 'Tuition a year'], ['livingExpenses', 'Living costs a month'], ['totalCost', 'Total'], ['fundingOptions', 'Funding']]} />
                        <Panel title="Key dates" data={plan.timelineAndMilestones} rows={[['monthsToApplication', 'Start applying'], ['applicationDeadline', 'Deadline'], ['decisionTimeline', 'Decision'], ['enrollmentDate', 'Classes start'], ['completionDate', 'Finish']]} />
                    </div>
                    <Panel title="Compared with other countries" data={plan.costComparison} rows={[['description', 'Cost'], ['valueForMoney', 'Value for money'], ['roi', 'Return']]} />
                </div>
            )}
        </>
    );
};

export default CareerPathModule;
