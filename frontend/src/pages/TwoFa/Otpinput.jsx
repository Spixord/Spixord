import './Otp.css';
import React, { useState } from 'react';
const OtpInput = () => {
    const [otp, setOtp] = useState(new Array(6).fill(''));

    const handleChange = (element, index) => {
        if (isNaN(element.value)) return false;

        setOtp([...otp.map((d, idx) => (idx === index ? element.value : d))]);

        //Focus next input
        if (element.nextSibling) {
            element.nextSibling.focus();
        }
    };

    return (
        <div className="row">
            <div className="col text-center">
                {otp.map((data, index) => {
                    return (
                        <input
                            className="otp-field"
                            type="text"
                            name="otp"
                            maxLength="1"
                            key={index}
                            value={data}
                            onChange={(e) => handleChange(e.target, index)}
                            onFocus={(e) => e.target.select()}
                        />
                    );
                })}

                <p>
                    <div className="otp-box-controller flex flex-col gap-2">
                        <button
                            className="btn btn-secondary relative left-40 mr-2 text-lg font-semibold hover:text-cyan-500"
                            onClick={setOtp([...otp.map('')])}
                        >
                            Clear
                        </button>
                        <button
                            className="w-96 rounded-xl border-zinc-400 bg-zinc-950 px-4 py-2 font-bold text-white hover:bg-neutral-800 hover:text-white"
                            onClick={alert('Entered OTP is ' + otp.join(''))}
                        >
                            Verify OTP
                        </button>
                    </div>
                </p>
            </div>
        </div>
        // </>
    );
};

export default OtpInput;
