import React from 'react';
import { RxEyeOpen, RxEyeClosed } from "react-icons/rx";

const EyeIcon = ({ showPassword, ...props }) => {
    return showPassword ? (
        <RxEyeOpen {...props} />
    ) : (
        <RxEyeClosed {...props} />
    );
};

export default EyeIcon;