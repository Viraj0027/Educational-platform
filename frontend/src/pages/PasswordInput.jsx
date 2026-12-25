import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const PasswordInput = props => {
    const [visible, setVisible] = useState(false);
    return (
        <div className="password">
            <input className="input" type={visible ? 'text' : 'password'} {...props} />
            <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    );
};

export default PasswordInput;
