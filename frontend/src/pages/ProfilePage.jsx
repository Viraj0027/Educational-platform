import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../api';
import AppShell, { PageHead } from '../components/AppShell.jsx';
import { Loading, Notice, Spinner, toast } from '../ui/index.jsx';
import { setAccount, useAccount } from '../ui/account.js';

const VIEWS = [{ id: 'back', label: 'Back to dashboard', icon: ArrowLeft }];
const FIELDS = [['studentId', 'Student ID'], ['course', 'Course'], ['department', 'Department'], ['year', 'Year'], ['semester', 'Semester'], ['phone', 'Phone', 'tel'], ['address', 'Address']];
const LISTS = [['skills', 'Skills'], ['interests', 'Interests'], ['achievements', 'Achievements']];
const PHOTO = 256;

// Crop to a small square so the photo loads fast and fits in the account
const shrinkPhoto = async file => {
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = PHOTO;
    canvas.height = PHOTO;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PHOTO, PHOTO);
    ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, PHOTO, PHOTO);
    return canvas.toDataURL('image/jpeg', 0.85);
};

const update = async changes => {
    const { data } = await api.put('/auth/me', changes);
    localStorage.setItem('token', data.token);
    setAccount(data.user);
};

const isEmpty = profile => [...FIELDS, ...LISTS].every(([key]) => !profile[key]?.length);

// Profiles used to live in the browser. Move one into the account the first time it is opened.
const importOldProfile = async account => {
    let old;
    try {
        old = JSON.parse(localStorage.getItem('userProfile'));
    } catch {
        old = null;
    }
    if (!old || old.email !== account.email || !isEmpty(account.profile)) return;
    await update({ profile: old });
    localStorage.removeItem('userProfile');
};

const ProfilePage = () => {
    const navigate = useNavigate();
    const { account, error } = useAccount();
    const [draft, setDraft] = useState(null); // set while editing
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (account) importOldProfile(account).catch(err => console.error('Could not import old profile:', err));
    }, [account]);

    const edit = () => {
        const { firstName, lastName, class: userClass, profilePicture, profile } = account;
        setDraft({ firstName, lastName, class: userClass, profilePicture, ...profile, ...Object.fromEntries(LISTS.map(([k]) => [k, (profile[k] || []).join(', ')])) });
    };
    const onChange = e => setDraft({ ...draft, [e.target.name]: e.target.value });

    const onPhoto = async e => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            const profilePicture = await shrinkPhoto(file);
            setDraft(d => ({ ...d, profilePicture }));
        } catch (err) {
            console.error('Could not read photo:', err);
            toast('That file could not be read as a photo.', 'bad');
        }
    };

    const save = async e => {
        e.preventDefault();
        setSaving(true);
        try {
            await update({
                firstName: draft.firstName,
                lastName: draft.lastName,
                ...(account.role === 'student' && draft.class && { class: draft.class }),
                profilePicture: draft.profilePicture,
                profile: {
                    ...Object.fromEntries(FIELDS.map(([k]) => [k, draft[k] || ''])),
                    ...Object.fromEntries(LISTS.map(([k]) => [k, draft[k].split(',').map(s => s.trim()).filter(Boolean)]))
                }
            });
            setDraft(null);
            toast('Profile saved');
        } catch (err) {
            console.error('Error saving profile:', err);
            toast(err.response?.data?.msg || 'Your profile could not be saved. Please try again.', 'bad');
        } finally {
            setSaving(false);
        }
    };

    const input = (key, label, type = 'text', extra) => (
        <div key={key} className="field"><label htmlFor={key}>{label}</label><input id={key} name={key} type={type} maxLength={200} className="input" value={draft[key] || ''} onChange={onChange} {...extra} /></div>
    );
    const photo = (draft || account)?.profilePicture;
    const avatar = <span className="avatar avatar-lg" style={photo ? { backgroundImage: `url(${photo})` } : undefined}>{!photo && account?.firstName?.[0]?.toUpperCase()}</span>;
    const profile = account?.profile || {};

    return (
        <AppShell views={VIEWS} view="" onView={() => navigate('/dashboard')}>
            <PageHead title="Profile">Saved to your account, so it’s there wherever you log in.</PageHead>
            {!account ? (error ? <Notice bad>Your profile could not be loaded. Refresh to try again.</Notice> : <Loading />) : draft ? (
                <form className="card stack" onSubmit={save}>
                    <div className="row">
                        {avatar}
                        <div className="field"><label htmlFor="photo">Photo</label><input id="photo" type="file" accept="image/*" onChange={onPhoto} /></div>
                        {draft.profilePicture && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setDraft({ ...draft, profilePicture: '' })}>Remove photo</button>}
                    </div>
                    <div className="form-grid">
                        {input('firstName', 'First name', 'text', { required: true })}
                        {input('lastName', 'Last name')}
                        {account.role === 'student' && (
                            <div className="field"><label htmlFor="class">Class</label><select id="class" name="class" className="input" required value={draft.class} onChange={onChange}><option value="">Choose your class</option>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>Class {i + 1}</option>)}</select></div>
                        )}
                        {FIELDS.map(([key, label, type]) => input(key, label, type))}
                    </div>
                    {LISTS.map(([key, label]) => <div key={key} className="field"><label htmlFor={key}>{label}</label><input id={key} name={key} className="input" value={draft[key]} onChange={onChange} /><span className="hint">Separate with commas</span></div>)}
                    <div className="row"><button className="btn btn-primary" disabled={saving}>{saving ? <><Spinner /> Saving…</> : 'Save profile'}</button><button type="button" className="btn btn-quiet" disabled={saving} onClick={() => setDraft(null)}>Cancel</button></div>
                </form>
            ) : (
                <section className="card stack">
                    <div className="row row-between"><div className="row">{avatar}<h2>{account.firstName} {account.lastName}</h2></div><button className="btn btn-secondary" onClick={edit}>Edit profile</button></div>
                    <dl className="facts">
                        <div><dt>Email</dt><dd>{account.email} <span className={`tag ${account.emailVerified ? 'tag-good' : 'tag-warn'}`}>{account.emailVerified ? 'Verified' : 'Not verified'}</span></dd></div>
                        {account.role === 'student' && <div><dt>Class</dt><dd>{account.class || <span className="muted">Not added</span>}</dd></div>}
                        {FIELDS.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{profile[key] || <span className="muted">Not added</span>}</dd></div>)}
                    </dl>
                    {LISTS.map(([key, label]) => <div key={key} className="stack-sm"><h3>{label}</h3>{profile[key]?.length ? <div className="row">{profile[key].map((t, i) => <span key={i} className="tag">{t}</span>)}</div> : <p className="muted">None added</p>}</div>)}
                </section>
            )}
        </AppShell>
    );
};

export default ProfilePage;
