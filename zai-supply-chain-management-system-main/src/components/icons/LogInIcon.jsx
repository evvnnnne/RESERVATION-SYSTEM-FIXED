import React from 'react';
import { LuLogIn } from "react-icons/lu";

const LogInIcon = React.forwardRef((props, ref) => {
    return <LuLogIn ref={ref} {...props} />;
});

LogInIcon.displayName = 'LogInIcon';

export default LogInIcon;