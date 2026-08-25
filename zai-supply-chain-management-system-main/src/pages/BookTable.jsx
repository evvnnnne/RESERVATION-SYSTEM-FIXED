import React, {
  useState,
  useEffect,
  useContext,
} from 'react';
import { useNavigate } from 'react-router';
import {
  FaCheck,
  FaTrash,
  FaCalendarAlt,
  FaClock,
  FaUserFriends,
  FaUser,
  FaEnvelope,
  FaShoppingCart,
  FaChevronLeft,
  FaChevronRight,
} from 'react-icons/fa';
import MainLayouts from '../layouts/MainLayout';
import { supabase } from '../utils/supabase';
import { SessionContext } from '../contexts/SessionContext';
import logoImage from '../assets/images/zais-logo.png';

// ============================================================
// DATABASE TABLE NAMES
// ============================================================

const RESERVATION_TABLE = 'customer_reservations';
const AUDIT_LOG_TABLE = 'audit_logs';

// ============================================================
// BUSINESS PRICING
// ============================================================

const DEFAULT_HALF_HOUR_PRICE = 70;
const DEFAULT_HOUR_PRICE = 130;

// ============================================================
// STORE HOURS
// ============================================================
//
// Monday - Friday : 12:00 PM - 12:00 AM
// Saturday        : 2:00 PM - 12:00 AM
// Sunday          : CLOSED
//
// 12:00 AM is internally represented as 1440 minutes.
//

const STORE_HOURS = {
  0: null,

  1: {
    open: 12 * 60,
    close: 24 * 60,
  },

  2: {
    open: 12 * 60,
    close: 24 * 60,
  },

  3: {
    open: 12 * 60,
    close: 24 * 60,
  },

  4: {
    open: 12 * 60,
    close: 24 * 60,
  },

  5: {
    open: 12 * 60,
    close: 24 * 60,
  },

  6: {
    open: 14 * 60,
    close: 24 * 60,
  },
};

// ============================================================
// GET STORE HOURS
// ============================================================

const getStoreHours = (dateString) => {
  if (!dateString) {
    return null;
  }

  const date = new Date(`${dateString}T12:00:00`);
  const day = date.getDay();

  return STORE_HOURS[day] || null;
};

// ============================================================
// TIME TO MINUTES
// ============================================================

const timeToMinutes = (time) => {
  if (!time) {
    return 0;
  }

  const [hour, minute] = time.split(':').map(Number);

  return hour * 60 + minute;
};

// ============================================================
// MINUTES TO TIME
// ============================================================

const minutesToTime = (minutes) => {
  let value = minutes;

  if (value >= 24 * 60) {
    value -= 24 * 60;
  }

  const hour = Math.floor(value / 60);
  const minute = value % 60;

  return `${String(hour).padStart(2, '0')}:${String(
    minute
  ).padStart(2, '0')}`;
};

// ============================================================
// GET END MINUTES
// ============================================================

const getEndMinutes = (startTime, endTime) => {
  if (!startTime || !endTime) {
    return 0;
  }

  const startMinutes = timeToMinutes(startTime);

  let endMinutes = timeToMinutes(endTime);

  if (endTime === '00:00') {
    endMinutes = 24 * 60;
  } else if (endMinutes < startMinutes) {
    endMinutes += 24 * 60;
  }

  return endMinutes;
};

// ============================================================
// TABLE PRICE CALCULATOR
// ============================================================

const calculateTablePrice = (
  startTime,
  endTime,
  table
) => {
  if (!startTime || !endTime || !table) {
    return {
      minutes: 0,
      price: 0,
      durationLabel: '',
    };
  }

  const startMinutes = timeToMinutes(startTime);

  const endMinutes = getEndMinutes(
    startTime,
    endTime
  );

  const minutes = endMinutes - startMinutes;

  if (minutes <= 0) {
    return {
      minutes: 0,
      price: 0,
      durationLabel: '',
    };
  }

  const hourlyPrice =
    Number(table.price_per_hour) ||
    DEFAULT_HOUR_PRICE;

  const halfHourPrice =
    Number(table.price_per_half_hour) ||
    DEFAULT_HALF_HOUR_PRICE;

  const hours = Math.floor(minutes / 60);

  const remainingMinutes = minutes % 60;

  let price = hours * hourlyPrice;

  if (remainingMinutes === 30) {
    price += halfHourPrice;
  }

  if (
    remainingMinutes !== 0 &&
    remainingMinutes !== 30
  ) {
    return {
      minutes,
      price: 0,
      durationLabel: '',
    };
  }

  const durationParts = [];

  if (hours > 0) {
    durationParts.push(
      `${hours} hour${hours > 1 ? 's' : ''}`
    );
  }

  if (remainingMinutes === 30) {
    durationParts.push('30 minutes');
  }

  return {
    minutes,
    price,
    durationLabel: durationParts.join(' '),
  };
};

// ============================================================
// FORMAT TIME
// ============================================================

const formatTime = (time) => {
  if (!time) {
    return '-';
  }

  const [hourString, minuteString] = time.split(':');

  let hour = Number(hourString);

  const minute = minuteString || '00';

  const suffix = hour >= 12 ? 'PM' : 'AM';

  hour = hour % 12 || 12;

  return `${hour}:${minute} ${suffix}`;
};

// ============================================================
// FORMAT DATE
// ============================================================

const formatReceiptDate = (dateString) => {
  if (!dateString) {
    return '-';
  }

  const date = new Date(
    `${dateString}T12:00:00`
  );

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

// ============================================================
// GET TODAY
// ============================================================

const getTodayString = () => {
  const today = new Date();

  return `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
};

// ============================================================
// GET PROFILE NAME
// ============================================================

const getProfileName = (profile) => {
  const firstName = profile?.first_name || '';
  const lastName = profile?.last_name || '';

  const fullName =
    `${firstName} ${lastName}`.trim();

  return fullName || 'Customer';
};

// ============================================================
// GENERATE RANDOM BOOKING CODE
// ============================================================

const generateBookingCode = (length = 4) => {
  const characters =
    'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  let result = '';

  for (let index = 0; index < length; index += 1) {
    const randomIndex = Math.floor(
      Math.random() * characters.length
    );

    result += characters[randomIndex];
  }

  return result;
};

// ============================================================
// GENERATE CUSTOMER-FACING BOOKING REFERENCE
// ============================================================
//
// FORMAT:
//
// ZBHB-YYYYMMDD-XXXX
//
// Example:
//
// ZBHB-20260822-A7K3
//
// ============================================================

const generateBookingReference = (
  reservationDate
) => {
  const cleanDate =
    reservationDate ||
    getTodayString();

  const datePart = cleanDate.replace(
    /-/g,
    ''
  );

  const randomPart =
    generateBookingCode(4);

  return `ZBHB-${datePart}-${randomPart}`;
};

// ============================================================
// STEP INDICATOR
// ============================================================

const StepIndicator = ({
  currentStep,
}) => {
  const steps = [
    'Table & Time',
    'Menu',
    'Confirmation',
  ];

  return (
    <div className="relative z-10 flex items-center justify-center gap-3 mb-8">

      {steps.map((label, index) => {
        const step = index + 1;

        const isDone =
          currentStep > step;

        const isActive =
          currentStep === step;

        return (
          <React.Fragment key={step}>

            <div className="flex items-center gap-2">

              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  isDone
                    ? 'bg-green-500 text-white'
                    : isActive
                    ? 'bg-[#204226] text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}
              >
                {isDone ? (
                  <FaCheck className="text-xs" />
                ) : (
                  step
                )}
              </div>

              <span
                className={`text-xs font-medium ${
                  isActive || isDone
                    ? 'text-black font-semibold'
                    : 'text-gray-400'
                }`}
              >
                {label}
              </span>

            </div>

            {index <
              steps.length - 1 && (
              <div
                className={`w-10 h-0.5 ${
                  currentStep > step
                    ? 'bg-[#204226]'
                    : 'bg-gray-200'
                }`}
              />
            )}

          </React.Fragment>
        );
      })}

    </div>
  );
};

// ============================================================
// STEP 1
// ============================================================

const Step1 = ({
  tables,
  booking,
  setBooking,
  profile,
  onNext,
  onCancel,
}) => {
  const [
    calendar,
    setCalendar,
  ] = useState(new Date());

  const todayString =
    getTodayString();

  const year =
    calendar.getFullYear();

  const month =
    calendar.getMonth();

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const dayNames = [
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
  ];

  const daysInMonth =
    new Date(
      year,
      month + 1,
      0
    ).getDate();

  const firstDay =
    new Date(
      year,
      month,
      1
    ).getDay();

  const emptyDays =
    firstDay === 0
      ? 6
      : firstDay - 1;

  const selectDate = (day) => {
    const dateString =
      `${year}-${String(
        month + 1
      ).padStart(2, '0')}-${String(
        day
      ).padStart(2, '0')}`;

    if (
      dateString <
      todayString
    ) {
      return;
    }

    const hours =
      getStoreHours(
        dateString
      );

    if (!hours) {
      alert(
        'The billiard hall is closed on Sundays.'
      );

      return;
    }

    setBooking((prev) => ({
      ...prev,
      date: dateString,
      start_time: '',
      end_time: '',
    }));
  };

  const previousMonth = () => {
    const currentMonth =
      new Date(
        year,
        month,
        1
      );

    const currentMonthStart =
      new Date(
        new Date().getFullYear(),
        new Date().getMonth(),
        1
      );

    if (
      currentMonth <=
      currentMonthStart
    ) {
      return;
    }

    setCalendar(
      new Date(
        year,
        month - 1,
        1
      )
    );
  };

  const nextMonth = () => {
    setCalendar(
      new Date(
        year,
        month + 1,
        1
      )
    );
  };

  const selectStartTime = (time) => {
    if (!booking.date) {
      alert(
        'Please select a date first.'
      );

      return;
    }

    const hours =
      getStoreHours(
        booking.date
      );

    if (!hours) {
      alert(
        'The billiard hall is closed on this date.'
      );

      return;
    }

    const selectedMinutes =
      timeToMinutes(time);

    if (
      selectedMinutes <
        hours.open ||
      selectedMinutes >=
        hours.close
    ) {
      alert(
        'Please select a time within store hours.'
      );

      return;
    }

    setBooking((prev) => ({
      ...prev,
      start_time: time,
      end_time: '',
    }));
  };

  const selectEndTime = (time) => {
    if (!booking.date) {
      alert(
        'Please select a date first.'
      );

      return;
    }

    if (!booking.start_time) {
      alert(
        'Please select a start time first.'
      );

      return;
    }

    const hours =
      getStoreHours(
        booking.date
      );

    if (!hours) {
      alert(
        'The billiard hall is closed on this date.'
      );

      return;
    }

    const startMinutes =
      timeToMinutes(
        booking.start_time
      );

    const endMinutes =
      time === '00:00'
        ? 24 * 60
        : timeToMinutes(
            time
          );

    if (
      endMinutes <=
      startMinutes
    ) {
      alert(
        'End time must be after the start time.'
      );

      return;
    }

    if (
      endMinutes >
      hours.close
    ) {
      alert(
        `The booking cannot extend past ${formatTime(
          minutesToTime(
            hours.close
          )
        )}.`
      );

      return;
    }

    setBooking((prev) => ({
      ...prev,
      end_time: time,
    }));
  };

  const selectedTable =
    tables.find(
      (table) =>
        table.id ===
        booking.table_id
    );

  const priceResult =
    calculateTablePrice(
      booking.start_time,
      booking.end_time,
      selectedTable
    );

  const selectedStoreHours =
    getStoreHours(
      booking.date
    );

  const startTimeOptions = [];

  if (selectedStoreHours) {
    for (
      let minutes =
        selectedStoreHours.open;
      minutes <
        selectedStoreHours.close;
      minutes += 30
    ) {
      if (
        minutes + 30 <=
        selectedStoreHours.close
      ) {
        startTimeOptions.push(
          minutesToTime(
            minutes
          )
        );
      }
    }
  }

  const endTimeOptions = [];

  if (
    selectedStoreHours &&
    booking.start_time
  ) {
    const startMinutes =
      timeToMinutes(
        booking.start_time
      );

    for (
      let minutes =
        startMinutes + 30;
      minutes <=
        selectedStoreHours.close;
      minutes += 30
    ) {
      endTimeOptions.push(
        minutesToTime(
          minutes
        )
      );
    }
  }

  const handleNext = () => {
    if (!booking.table_id) {
      alert(
        'Please select a table.'
      );

      return;
    }

    if (!booking.date) {
      alert(
        'Please select a date.'
      );

      return;
    }

    if (
      booking.date <
      todayString
    ) {
      alert(
        'You cannot select a date in the past.'
      );

      return;
    }

    const hours =
      getStoreHours(
        booking.date
      );

    if (!hours) {
      alert(
        'The billiard hall is closed on Sundays.'
      );

      return;
    }

    if (!booking.start_time) {
      alert(
        'Please select a start time.'
      );

      return;
    }

    if (!booking.end_time) {
      alert(
        'Please select an end time.'
      );

      return;
    }

    const startMinutes =
      timeToMinutes(
        booking.start_time
      );

    const endMinutes =
      getEndMinutes(
        booking.start_time,
        booking.end_time
      );

    if (
      startMinutes <
        hours.open ||
      startMinutes >=
        hours.close
    ) {
      alert(
        'The selected start time is outside store hours.'
      );

      return;
    }

    if (
      endMinutes <=
      startMinutes
    ) {
      alert(
        'The end time must be after the start time.'
      );

      return;
    }

    if (
      endMinutes >
      hours.close
    ) {
      alert(
        'The selected booking extends beyond store hours.'
      );

      return;
    }

    if (
      priceResult.minutes %
        30 !==
      0
    ) {
      alert(
        'Booking times must be in 30-minute increments.'
      );

      return;
    }

    if (
      priceResult.minutes <=
      0
    ) {
      alert(
        'Please select a valid booking time.'
      );

      return;
    }

    onNext();
  };

  return (
    <div className="relative z-10 border border-gray-200 rounded-2xl p-6 bg-white shadow-sm">

      <h2 className="text-base font-bold text-black mb-1">
        Step 1: Select Table and Time
      </h2>

      <p className="text-gray-500 text-xs mb-6">
        Choose your preferred billiard
        table, date, start time, and end time.
      </p>

      <p className="font-semibold text-xs text-black mb-3">
        Select Table
      </p>

      {tables.length === 0 ? (
        <div className="border border-red-200 bg-red-50 rounded-xl p-4 mb-6">
          <p className="text-xs font-semibold text-red-700">
            No active billiard tables found.
          </p>

          <p className="text-[11px] text-red-500 mt-1">
            Please check your Supabase
            <strong> tables </strong>
            table and make sure
            <strong> is_active = true</strong>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4 mb-6 w-full">
          {tables.map((table) => {
            const isSelected =
              booking.table_id ===
              table.id;

            return (
              <button
                key={table.id}
                type="button"
                onClick={() =>
                  setBooking(
                    (prev) => ({
                      ...prev,
                      table_id:
                        table.id,
                    })
                  )
                }
                className={`relative z-20 border rounded-xl p-3 flex flex-col items-center justify-center w-full min-h-[190px] transition-all cursor-pointer select-none ${
                  isSelected
                    ? 'border-[#204226] ring-1 ring-[#204226] bg-green-50 shadow-md'
                    : 'border-gray-200 bg-white hover:border-[#204226] hover:shadow-sm'
                }`}
              >
                <div
                  className={`text-white text-[12px] font-semibold px-3 py-0.5 rounded-full mb-2 ${
                    isSelected
                      ? 'bg-[#204226]'
                      : 'bg-black'
                  }`}
                >
                  Table {table.table_number}
                </div>

                <div
                  className={`w-16 h-20 rounded-lg border flex flex-col items-center justify-center p-1 ${
                    isSelected
                      ? 'bg-green-100 border-[#204226]'
                      : 'bg-gray-100 border-gray-300'
                  }`}
                >
                  <div className="w-12 h-16 border border-gray-400 rounded flex flex-col justify-between items-center py-1">
                    <div className="w-6 h-0.5 bg-gray-400 rounded-full" />
                    <div className="w-3 h-3 rounded-full border border-gray-500" />
                    <div className="w-6 h-0.5 bg-gray-400 rounded-full" />
                  </div>
                </div>

                <div className="h-4 mt-2 flex items-center">
                  {isSelected && (
                    <span className="text-[11px] font-semibold text-[#204226]">
                      SELECTED
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <p className="font-semibold text-xs text-black mb-3 flex items-center gap-2">
        <FaCalendarAlt className="text-black" />
        Select Date
      </p>

      <div className="border border-gray-100 rounded-2xl p-4 bg-white shadow-sm mb-6">

        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={previousMonth}
            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 cursor-pointer"
          >
            <FaChevronLeft className="text-[10px]" />
          </button>

          <span className="text-xs font-bold text-gray-800">
            {monthNames[month]} {year}
          </span>

          <button
            type="button"
            onClick={nextMonth}
            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 cursor-pointer"
          >
            <FaChevronRight className="text-[10px]" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day) => (
            <div
              key={day}
              className="text-center text-[9px] font-semibold text-gray-400 py-1"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">

          {Array.from({
            length: emptyDays,
          }).map((_, index) => (
            <div
              key={`empty-${index}`}
              className="h-8"
            />
          ))}

          {Array.from({
            length: daysInMonth,
          }).map((_, index) => {
            const day = index + 1;

            const dateString =
              `${year}-${String(
                month + 1
              ).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;

            const isPast =
              dateString <
              todayString;

            const date =
              new Date(
                `${dateString}T12:00:00`
              );

            const isSunday =
              date.getDay() === 0;

            const isSelected =
              booking.date ===
              dateString;

            const disabled =
              isPast ||
              isSunday;

            return (
              <button
                key={day}
                type="button"
                disabled={disabled}
                onClick={() =>
                  selectDate(day)
                }
                className={`h-10 rounded-lg text-[10px] font-medium transition-all ${
                  isSelected
                    ? 'bg-[#204226] text-white font-bold'
                    : disabled
                    ? 'text-gray-300 bg-gray-50 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100 cursor-pointer'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {booking.date && (
          <div className="mt-4 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
            {selectedStoreHours ? (
              <p className="text-[12px] text-gray-600">
                <span className="font-bold">
                  Store Hours:
                </span>{' '}
                {formatTime(
                  minutesToTime(
                    selectedStoreHours.open
                  )
                )}{' '}
                - 12:00 AM
              </p>
            ) : (
              <p className="text-[10px] text-red-500 font-semibold">
                Closed on Sundays
              </p>
            )}
          </div>
        )}
      </div>

      {booking.date && (
        <div className="mb-5 bg-green-50 border border-green-100 rounded-lg px-4 py-2">
          <p className="text-[12px] text-[#204226]">
            Selected date:
            <span className="font-bold ml-1">
              {formatReceiptDate(
                booking.date
              )}
            </span>
          </p>
        </div>
      )}

      <div className="relative z-20 mb-5">

        <p className="text-xs font-semibold text-black mb-3 flex items-center gap-1.5">
          <FaClock className="text-black" />
          Select Start Time
        </p>

        {!booking.date ? (
          <div className="border border-gray-200 bg-gray-50 rounded-lg p-4">
            <p className="text-[10px] text-gray-400 text-center">
              Please select a date first.
            </p>
          </div>
        ) : !selectedStoreHours ? (
          <div className="border border-red-200 bg-red-50 rounded-xl p-4">
            <p className="text-[10px] text-red-600 text-center font-semibold">
              Sorry, Zai's Billiard Hall and Bar is closed on Sundays.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3">
            {startTimeOptions.map(
              (time) => {
                const isSelected =
                  booking.start_time ===
                  time;

                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() =>
                      selectStartTime(
                        time
                      )
                    }
                    className={`border rounded-lg px-2 py-2 text-[10px] font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#204226] bg-[#204226] text-white ring-1 ring-[#204226]'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-[#204226] hover:bg-green-50'
                    }`}
                  >
                    {formatTime(time)}
                  </button>
                );
              }
            )}
          </div>
        )}
      </div>

      <div className="relative z-20 mb-5">

        <p className="text-xs font-semibold text-black mb-3 flex items-center gap-1.5">
          <FaClock className="text-black" />
          Select End Time
        </p>

        {!booking.start_time ? (
          <div className="border border-gray-200 bg-gray-50 rounded-xl p-4">
            <p className="text-[10px] text-gray-400 text-center">
              Please select a start time first.
            </p>
          </div>
        ) : endTimeOptions.length === 0 ? (
          <div className="border border-red-200 bg-red-50 rounded-xl p-4">
            <p className="text-[10px] text-red-600 text-center font-semibold">
              No available end time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3">
            {endTimeOptions.map(
              (time) => {
                const isSelected =
                  booking.end_time ===
                  time;

                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() =>
                      selectEndTime(
                        time
                      )
                    }
                    className={`border rounded-lg px-2 py-2 text-[10px] font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#204226] bg-[#204226] text-white ring-1 ring-[#204226]'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-[#204226] hover:bg-green-50'
                    }`}
                  >
                    {formatTime(time)}
                  </button>
                );
              }
            )}
          </div>
        )}
      </div>

      {booking.start_time &&
        booking.end_time && (
          <div className="mb-6 bg-yellow-50 border border-[#F1D684] rounded-lg px-4 py-3 text-xs text-yellow-800">

            {priceResult.minutes >
              0 &&
            priceResult.minutes %
              30 ===
              0 ? (
              <div className="space-y-2">

                <div className="flex justify-between items-center">
                  <div>
                    <span>
                      Booking Time:
                    </span>

                    <span className="font-semibold ml-1">
                      {formatTime(
                        booking.start_time
                      )}{' '}
                      -{' '}
                      {formatTime(
                        booking.end_time
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t border-yellow-200 pt-2">
                  <div>
                    <span>
                      Duration:
                    </span>

                    <span className="font-semibold ml-1">
                      {
                        priceResult.durationLabel
                      }
                    </span>
                  </div>

                  <div className="font-bold">
                    ₱
                    {priceResult.price.toFixed(
                      0
                    )}
                  </div>
                </div>

              </div>
            ) : (
              <span>
                Please select a valid booking duration.
              </span>
            )}
          </div>
        )}

      <div className="relative z-20 mb-5">

        <p className="text-xs font-semibold text-black mb-2 flex items-center gap-1.5">
          <FaUserFriends className="text-black" />
          Number of Players
        </p>

        <input
          type="number"
          min="1"
          max="10"
          value={
            booking.num_players
          }
          onChange={(event) => {
            let value =
              parseInt(
                event.target.value,
                10
              );

            if (
              Number.isNaN(value)
            ) {
              value = 1;
            }

            value = Math.max(
              1,
              Math.min(
                10,
                value
              )
            );

            setBooking(
              (prev) => ({
                ...prev,
                num_players:
                  value,
              })
            );
          }}
          className="w-full bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#204226]"
        />
      </div>

      <p className="font-semibold text-xs text-black mb-3">
        Customer Information
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">

        <div className="relative z-20">
          <label className="text-[12px] font-medium text-black mb-1 flex items-center gap-1">
            <FaUser className="text-black text-[10px]" />
            Full Name
          </label>

          <div className="w-full bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 font-medium">
            {getProfileName(profile)}
          </div>
        </div>

        <div className="relative z-20">
          <label className="text-[12px] font-medium text-black mb-1 flex items-center gap-1">
            <FaEnvelope className="text-black text-[10px]" />
            Email Address
          </label>

          <div className="w-full bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 font-medium truncate">
            {profile?.email ||
              'No email available'}
          </div>
        </div>

      </div>

      <div className="relative z-30 flex justify-between items-center">

        <button
          type="button"
          onClick={onCancel}
          className="border border-gray-300 text-gray-700 text-xs font-semibold px-6 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={
            !booking.table_id ||
            !booking.date ||
            !booking.start_time ||
            !booking.end_time
          }
          className="bg-[#204226] text-white text-xs font-semibold px-8 py-2 rounded-lg hover:bg-[#18331e] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Next
        </button>

      </div>
    </div>
  );
};

// ============================================================
// STEP 2
// ============================================================

const Step2 = ({
  booking,
  setBooking,
  onNext,
  onBack,
}) => {
  const [
    products,
    setProducts,
  ] = useState([]);

  const [
    activeTab,
    setActiveTab,
  ] = useState('Food');

  const [
    selectedProduct,
    setSelectedProduct,
  ] = useState(null);

  const [
    selectedVariant,
    setSelectedVariant,
  ] = useState(null);

  const tabs = [
    'Food',
    'Beverages',
  ];

  useEffect(() => {
    const fetchProducts =
      async () => {
        const {
          data,
          error,
        } = await supabase
          .from('products')
          .select(`
            *,
            product_variants (
              id,
              variant_name,
              price,
              is_available
            )
          `)
          .eq(
            'is_available',
            true
          );

        if (error) {
          console.error(
            'PRODUCT FETCH ERROR:',
            error
          );

          return;
        }

        setProducts(
          data || []
        );
      };

    fetchProducts();
  }, []);

  const hasVariants =
    (product) => {
      return (
        product.product_variants &&
        product.product_variants.length >
          0
      );
    };

  const addProductToCart =
    (product) => {
      setBooking(
        (prev) => {
          const cart =
            prev.cart || [];

          const existing =
            cart.find(
              (item) =>
                item.id ===
                  product.id &&
                !item.variant_id
            );

          if (existing) {
            return {
              ...prev,
              cart:
                cart.map(
                  (item) =>
                    item.id ===
                      product.id &&
                    !item.variant_id
                      ? {
                          ...item,
                          qty:
                            Number(
                              item.qty
                            ) + 1,
                        }
                      : item
                ),
            };
          }

          return {
            ...prev,
            cart: [
              ...cart,
              {
                ...product,
                qty: 1,
                variant_id:
                  null,
                variant_name:
                  null,
              },
            ],
          };
        }
      );
    };

  const addVariantToCart =
    (
      product,
      variant
    ) => {
      setBooking(
        (prev) => {
          const cart =
            prev.cart || [];

          const existing =
            cart.find(
              (item) =>
                item.id ===
                  product.id &&
                item.variant_id ===
                  variant.id
            );

          if (existing) {
            return {
              ...prev,
              cart:
                cart.map(
                  (item) =>
                    item.id ===
                        product.id &&
                    item.variant_id ===
                        variant.id
                      ? {
                          ...item,
                          qty:
                            Number(
                              item.qty
                            ) + 1,
                        }
                      : item
                ),
            };
          }

          return {
            ...prev,
            cart: [
              ...cart,
              {
                ...product,
                price:
                  Number(
                    variant.price
                  ),
                variant_id:
                  variant.id,
                variant_name:
                  variant.variant_name,
                qty: 1,
              },
            ],
          };
        }
      );

      setSelectedProduct(null);
      setSelectedVariant(null);
    };

  const handleAddToCart =
    (product) => {
      if (
        hasVariants(product)
      ) {
        setSelectedProduct(
          product
        );

        setSelectedVariant(
          null
        );

        return;
      }

      addProductToCart(
        product
      );
    };

  const updateQty = (
    productId,
    variantId,
    delta
  ) => {
    setBooking(
      (prev) => ({
        ...prev,
        cart:
          (prev.cart || [])
            .map(
              (item) => {
                const sameProduct =
                  item.id ===
                  productId;

                const itemVariantId =
                  item.variant_id ??
                  null;

                const currentVariantId =
                  variantId ??
                  null;

                const sameVariant =
                  itemVariantId ===
                  currentVariantId;

                if (
                  sameProduct &&
                  sameVariant
                ) {
                  return {
                    ...item,
                    qty:
                      Number(
                        item.qty
                      ) +
                      delta,
                  };
                }

                return item;
              }
            )
            .filter(
              (item) =>
                Number(
                  item.qty
                ) > 0
            ),
      })
    );
  };

  const removeFromCart =
    (
      productId,
      variantId
    ) => {
      setBooking(
        (prev) => ({
          ...prev,
          cart:
            (prev.cart || [])
              .filter(
                (item) => {
                  const itemVariantId =
                    item.variant_id ??
                    null;

                  const currentVariantId =
                    variantId ??
                    null;

                  const isSameItem =
                    item.id ===
                      productId &&
                    itemVariantId ===
                      currentVariantId;

                  return !isSameItem;
                }
              ),
        })
      );
    };

  const cart =
    booking.cart || [];

  const total =
    cart.reduce(
      (
        sum,
        item
      ) =>
        sum +
        Number(
          item.price
        ) *
          Number(
            item.qty
          ),
      0
    );

  const filteredProducts =
    products.filter(
      (product) =>
        product.category ===
        activeTab
    );

  return (
    <div className="relative z-10 space-y-6">

      <div className="border border-gray-200 rounded-2xl p-6 bg-white shadow-sm">

        <h2 className="text-base font-bold text-black mb-1">
          Step 2: Food & Beverages
          (Optional)
        </h2>

        <p className="text-gray-500 text-xs mb-6">
          Pre-order foods and drinks
          for your reservation.
        </p>

        <div className="flex bg-[#F1D684] p-1 rounded-xl mb-6">

          {tabs.map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() =>
                  setActiveTab(
                    tab
                  )
                }
                className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  activeTab ===
                  tab
                    ? 'bg-white text-black shadow-sm'
                    : 'text-gray-700 hover:text-black'
                }`}
              >
                {tab}
              </button>
            )
          )}

        </div>

        {filteredProducts.length ===
        0 ? (
          <div className="border border-gray-100 rounded-lg p-5 text-center">
            <p className="text-xs text-gray-500">
              No {activeTab.toLowerCase()} available.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">

            {filteredProducts.map(
              (product) => {

                const productHasVariants =
                  hasVariants(
                    product
                  );

                const normalCartItem =
                  cart.find(
                    (item) =>
                      item.id ===
                        product.id &&
                      !item.variant_id
                  );

                const productCartItems =
                  cart.filter(
                    (item) =>
                      item.id ===
                      product.id
                  );

                return (
                  <div
                    key={
                      product.id
                    }
                    className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                  >

                    <div className="flex gap-3 p-2">

                      <div className="w-28 h-28 flex-shrink-0 bg-gray-200 rounded-md flex items-center justify-center">
                        <span className="text-[10px] text-gray-400 font-medium">
                          Image
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">

                        <div>

                          <p className="text-[14px] font-bold text-black leading-tight">
                            {
                              product.product_name
                            }
                          </p>

                          {product.description && (
                            <p className="text-[12px] text-gray-400 leading-tight mt-1 line-clamp-2">
                              {
                                product.description
                              }
                            </p>
                          )}

                          {productHasVariants ? (
                            <p className="text-[12px] font-semibold text-gray-700 mt-2">
                              From ₱
                              {(() => {
                                const availableVariants =
                                  product.product_variants.filter(
                                    (
                                      variant
                                    ) =>
                                      variant.is_available !==
                                      false
                                  );

                                if (
                                  availableVariants.length ===
                                  0
                                ) {
                                  return '0';
                                }

                                return Math.min(
                                  ...availableVariants.map(
                                    (
                                      variant
                                    ) =>
                                      Number(
                                        variant.price
                                      ) ||
                                      0
                                  )
                                ).toFixed(
                                  0
                                );
                              })()}
                            </p>
                          ) : (
                            <p className="text-[14px] font-semibold text-gray-700 mt-1.5">
                              ₱
                              {Number(
                                product.price
                              ).toFixed(
                                0
                              )}
                            </p>
                          )}

                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleAddToCart(
                              product
                            )
                          }
                          className="bg-[#204226] text-white rounded-lg px-3 py-1.5 text-[10px] font-bold w-fit cursor-pointer hover:bg-[#18331e] transition-colors mt-1"
                        >
                          {productHasVariants
                            ? 'CHOOSE OPTIONS'
                            : 'ADD TO CART'}
                        </button>

                      </div>

                    </div>

                    {!productHasVariants &&
                      normalCartItem && (
                        <div className="border-t border-gray-100 px-2 py-1.5 flex items-center justify-end gap-2">

                          <button
                            type="button"
                            onClick={() =>
                              updateQty(
                                product.id,
                                null,
                                -1
                              )
                            }
                            className="w-5 h-5 bg-black text-white rounded text-[12px] cursor-pointer hover:bg-gray-800"
                          >
                            -
                          </button>

                          <span className="text-[12px] font-semibold w-4 text-center">
                            {
                              normalCartItem.qty
                            }
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQty(
                                product.id,
                                null,
                                1
                              )
                            }
                            className="w-5 h-5 bg-black text-white rounded text-[12px] cursor-pointer hover:bg-gray-800"
                          >
                            +
                          </button>

                        </div>
                      )}

                    {productHasVariants &&
                      productCartItems.length >
                        0 && (
                        <div className="border-t border-gray-100 px-3 py-2 space-y-1.5">

                          {productCartItems.map(
                            (item) => (
                              <div
                                key={`${item.id}-${item.variant_id}`}
                                className="flex items-center justify-between"
                              >

                                <div className="min-w-0">

                                  <p className="text-[12px] font-semibold text-gray-800">
                                    {
                                      item.variant_name
                                    }
                                  </p>

                                  <p className="text-[12px] text-gray-500">
                                    ₱
                                    {Number(
                                      item.price
                                    ).toFixed(
                                      0
                                    )}
                                    {' × '}
                                    {
                                      item.qty
                                    }
                                  </p>

                                </div>

                                <div className="flex items-center gap-1.5">

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQty(
                                        item.id,
                                        item.variant_id,
                                        -1
                                      )
                                    }
                                    className="w-5 h-5 bg-black text-white rounded text-[10px] cursor-pointer hover:bg-gray-800"
                                  >
                                    -
                                  </button>

                                  <span className="text-[9px] font-semibold w-3 text-center">
                                    {
                                      item.qty
                                    }
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQty(
                                        item.id,
                                        item.variant_id,
                                        1
                                      )
                                    }
                                    className="w-5 h-5 bg-black text-white rounded text-[10px] cursor-pointer hover:bg-gray-800"
                                  >
                                    +
                                  </button>

                                </div>

                              </div>
                            )
                          )}

                        </div>
                      )}

                  </div>
                );
              }
            )}

          </div>
        )}

        <div className="mt-6">

          <div className="flex items-center gap-2 mb-3">
            <FaShoppingCart className="text-gray-700 text-xs" />
            <p className="text-xs font-bold">
              Your Order
            </p>
          </div>

          {cart.length === 0 ? (
            <div className="bg-gray-50 rounded-xl p-4 text-center">
              <p className="text-[10px] text-gray-400">
                No food or beverages added.
              </p>
            </div>
          ) : (
            <div className="space-y-2">

              {cart.map(
                (item) => (
                  <div
                    key={`${item.id}-${item.variant_id || 'normal'}`}
                    className="flex items-center justify-between border border-gray-100 rounded-xl px-3 py-2"
                  >

                    <div className="min-w-0">

                      <p className="text-[14px] font-semibold truncate">
                        {
                          item.product_name
                        }
                      </p>

                      {item.variant_name && (
                        <p className="text-[11px] font-medium text-[#204226]">
                          {
                            item.variant_name
                          }
                        </p>
                      )}

                      <p className="text-[12px] text-gray-400">
                        ₱
                        {Number(
                          item.price
                        ).toFixed(
                          0
                        )}
                        {' × '}
                        {
                          item.qty
                        }
                      </p>

                    </div>

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          updateQty(
                            item.id,
                            item.variant_id ||
                              null,
                            -1
                          )
                        }
                        className="w-5 h-5 bg-black text-white rounded text-[10px] cursor-pointer hover:bg-gray-800"
                      >
                        -
                      </button>

                      <span className="text-xs font-semibold w-4 text-center">
                        {
                          item.qty
                        }
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateQty(
                            item.id,
                            item.variant_id ||
                              null,
                            1
                          )
                        }
                        className="w-5 h-5 bg-black text-white rounded text-[10px] cursor-pointer hover:bg-gray-800"
                      >
                        +
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(
                            item.id,
                            item.variant_id ||
                              null
                          )
                        }
                        className="text-[#CA2928] ml-2 cursor-pointer hover:text-red-700"
                        title="Remove item"
                      >
                        <FaTrash className="text-xs" />
                      </button>

                    </div>

                  </div>
                )
              )}

            </div>
          )}

        </div>

        <div className="flex justify-between border-t pt-3 mt-5 mb-6">
          <span className="text-xs font-bold">
            Food & Beverages:
          </span>

          <span className="text-xs font-extrabold">
            ₱
            {total.toFixed(0)}
          </span>
        </div>

        <div className="flex justify-between">

          <button
            type="button"
            onClick={onBack}
            className="border border-gray-300 px-6 py-2 rounded-lg text-xs font-semibold cursor-pointer hover:bg-gray-50 transition-colors"
          >
            Back
          </button>

          <div className="flex gap-3">

            <button
              type="button"
              onClick={onNext}
              className="border border-gray-300 px-6 py-2 rounded-lg text-xs font-semibold cursor-pointer hover:bg-gray-50 transition-colors"
            >
              Skip
            </button>

            <button
              type="button"
              onClick={onNext}
              className="bg-[#204226] text-white px-8 py-2 rounded-lg text-xs font-semibold cursor-pointer hover:bg-[#18331e] transition-colors"
            >
              Next
            </button>

          </div>

        </div>

      </div>

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">

          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl p-5">

            <div className="flex items-start justify-between mb-4">

              <div>
                <h3 className="text-sm font-bold text-black">
                  {
                    selectedProduct.product_name
                  }
                </h3>

                <p className="text-[10px] text-gray-400 mt-1">
                  Please select an option.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  setSelectedVariant(null);
                }}
                className="text-gray-400 hover:text-black text-lg cursor-pointer"
              >
                ×
              </button>

            </div>

            <div className="space-y-2">

              {selectedProduct.product_variants
                ?.filter(
                  (variant) =>
                    variant.is_available !==
                    false
                )
                .map(
                  (variant) => (
                    <button
                      key={
                        variant.id
                      }
                      type="button"
                      onClick={() =>
                        setSelectedVariant(
                          variant
                        )
                      }
                      className={`w-full flex items-center justify-between border rounded-xl px-3 py-3 text-left transition-all cursor-pointer ${
                        selectedVariant?.id ===
                        variant.id
                          ? 'border-[#204226] bg-[#204226]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >

                      <div className="flex items-center gap-3">

                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            selectedVariant?.id ===
                            variant.id
                              ? 'border-[#204226]'
                              : 'border-gray-300'
                          }`}
                        >
                          {selectedVariant?.id ===
                            variant.id && (
                            <div className="w-2 h-2 rounded-full bg-[#204226]" />
                          )}
                        </div>

                        <span className="text-xs font-semibold text-black">
                          {
                            variant.variant_name
                          }
                        </span>

                      </div>

                      <span className="text-xs font-bold text-gray-700">
                        ₱
                        {Number(
                          variant.price
                        ).toFixed(
                          0
                        )}
                      </span>

                    </button>
                  )
                )}

            </div>

            <div className="flex gap-2 mt-5">

              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  setSelectedVariant(null);
                }}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg text-xs font-semibold cursor-pointer hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  !selectedVariant
                }
                onClick={() => {
                  if (
                    selectedVariant
                  ) {
                    addVariantToCart(
                      selectedProduct,
                      selectedVariant
                    );
                  }
                }}
                className={`flex-1 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedVariant
                    ? 'bg-[#204226] text-white hover:bg-[#18331e] cursor-pointer'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                ADD TO CART
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
};

// ============================================================
// STEP 3
// ============================================================

const Step3 = ({
  booking,
  tables,
  profile,
  onBack,
  onConfirm,
  submitting,
}) => {
  const table =
    tables.find(
      (item) =>
        item.id ===
        booking.table_id
    );

  const cart =
    booking.cart || [];

  const tablePrice =
    calculateTablePrice(
      booking.start_time,
      booking.end_time,
      table
    );

  const tableTotal =
    tablePrice.price;

  const foodTotal =
    cart.reduce(
      (
        sum,
        item
      ) =>
        sum +
        Number(
          item.price
        ) *
          Number(
            item.qty
          ),
      0
    );

  const grandTotal =
    tableTotal +
    foodTotal;

  const customerName =
    getProfileName(
      profile
    );

  const customerEmail =
    profile?.email ||
    '-';

  return (
    <div className="relative z-10 space-y-4">

      <div className="border border-gray-200 rounded-2xl p-6 bg-white shadow-sm">

        <h2 className="text-base font-bold text-black mb-6">
          Booking Summary
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

          <div>

            <p className="font-semibold text-xs text-black mb-2">
              Reservation Details
            </p>

            <div className="bg-gray-50 rounded-xl p-3 text-xs space-y-2">

              <div className="flex items-center gap-2 text-gray-600">
                <FaCalendarAlt className="text-black text-[10px]" />

                <span>
                  Date:
                </span>

                <span className="font-semibold text-black ml-auto">
                  {formatReceiptDate(
                    booking.date
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 text-gray-600">
                <FaClock className="text-black text-[10px]" />

                <span>
                  Time:
                </span>

                <span className="font-semibold text-black ml-auto text-right">
                  {formatTime(
                    booking.start_time
                  )}{' '}
                  -{' '}
                  {formatTime(
                    booking.end_time
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 text-gray-600">
                <FaUserFriends className="text-black text-[10px]" />

                <span>
                  Players:
                </span>

                <span className="font-semibold text-black ml-auto">
                  {
                    booking.num_players
                  }
                </span>
              </div>

              <div className="flex justify-between text-gray-600">
                <span>
                  Table:
                </span>

                <span className="font-semibold text-black">
                  Table{' '}
                  {
                    table?.table_number ||
                    '-'
                  }
                </span>
              </div>

            </div>

          </div>

          <div>

            <p className="font-semibold text-xs text-black mb-2">
              Customer Information
            </p>

            <div className="bg-gray-50 rounded-xl p-3 text-xs space-y-2">

              <div className="flex justify-between gap-2">
                <span className="text-black">
                  Name:
                </span>

                <span className="font-semibold text-black text-right">
                  {
                    customerName
                  }
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-black">
                  Email:
                </span>

                <span className="font-semibold text-black text-right break-all">
                  {
                    customerEmail
                  }
                </span>
              </div>

            </div>

          </div>

        </div>

        <p className="font-semibold text-xs text-black mb-2">
          Cost Breakdown
        </p>

        <div className="border-t border-b border-gray-100 py-3 text-xs space-y-3 mb-4">

          <div className="flex justify-between text-gray-600">

            <div>
              <p className="font-medium text-black">
                Table:
              </p>

              <p className="text-[10px] text-gray-400">
                Table{' '}
                {
                  table?.table_number ||
                  '-'
                }{' '}
                (
                {
                  tablePrice.durationLabel ||
                  'Duration'
                }
                )
              </p>
            </div>

            <span className="font-semibold text-black">
              ₱
              {tableTotal.toFixed(
                0
              )}
            </span>

          </div>

          {cart.length > 0 && (
            <div className="flex justify-between text-gray-600">

              <div>
                <p className="font-medium text-black">
                  Food and Beverages:
                </p>

                {cart.map(
                  (item) => (
                    <p
                      key={`${item.id}-${item.variant_id || 'normal'}`}
                      className="text-[10px] text-gray-400"
                    >
                      {
                        item.product_name
                      }

                      {item.variant_name &&
                        ` (${item.variant_name})`}

                      {' × '}
                      {
                        item.qty
                      }
                    </p>
                  )
                )}
              </div>

              <span className="font-semibold text-black">
                ₱
                {foodTotal.toFixed(
                  0
                )}
              </span>

            </div>
          )}

          <div className="pt-2 border-t border-gray-100 flex justify-between font-bold text-black">
            <span>
              Total Amount
            </span>

            <span>
              ₱
              {grandTotal.toFixed(
                0
              )}
            </span>
          </div>

          <div className="flex justify-between text-amber-700 font-semibold pt-1">

            <div>
              <span>
                Balance:
              </span>

              <p className="text-[9px] text-gray-400 font-normal">
                *Balance to be paid at the counter
              </p>
            </div>

            <span>
              ₱
              {grandTotal.toFixed(
                0
              )}
            </span>

          </div>

        </div>

      </div>

      <div className="bg-[#F1D684]/30 border border-[#F1D684] text-gray-800 text-[11px] rounded-xl p-3">

        <strong>
          Note:
        </strong>{' '}

        Please be advised that your reservation will be confirmed
        once we verify your booking.

      </div>

      <div className="flex justify-between items-center pt-2">

        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="border border-gray-300 bg-white text-gray-700 text-xs font-semibold px-6 py-2 rounded-lg hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
        >
          Back
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={submitting}
          className="bg-[#204226] text-white text-xs font-semibold px-8 py-2 rounded-lg hover:bg-[#18331e] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {submitting
            ? 'Confirming...'
            : 'Confirm'}
        </button>

      </div>

    </div>
  );
};

// ============================================================
// STEP 4 - PRINTABLE RECEIPT
// ============================================================

const Receipt = ({
  reservation,
  profile,
  tables,
  onBack,
  onViewReservation,
}) => {
  const table =
    tables.find(
      (item) =>
        item.id ===
        reservation.table_id
    );

  let cart = [];

  if (
    Array.isArray(
      reservation.pre_order
    )
  ) {
    cart =
      reservation.pre_order;
  } else if (
    reservation.pre_order
  ) {
    try {
      cart =
        typeof reservation.pre_order ===
        'string'
          ? JSON.parse(
              reservation.pre_order
            )
          : reservation.pre_order;
    } catch {
      cart = [];
    }
  }

  if (!Array.isArray(cart)) {
    cart = [];
  }

  const customerName =
    getProfileName(
      profile
    );

  const customerEmail =
    profile?.email ||
    '-';

  const tablePrice =
    calculateTablePrice(
      reservation.start_time,
      reservation.end_time,
      table
    );

  const foodTotal =
    cart.reduce(
      (
        sum,
        item
      ) =>
        sum +
        Number(
          item.price
        ) *
          Number(
            item.qty
          ),
      0
    );

  const calculatedTotal =
    tablePrice.price +
    foodTotal;

  const reservationTotal =
    Number(
      reservation.total_amount
    ) || calculatedTotal;

  const bookingReference =
    reservation.booking_reference ||
    'ZBHB-PENDING';

  return (
    <>
      <style>
        {`
          @media print {
            @page {
              size: 80mm auto;
              margin: 0;
            }

            html,
            body {
              margin: 0 !important;
              padding: 0 !important;
              width: 80mm !important;
              background: white !important;
            }

            body * {
              visibility: hidden !important;
            }

            .receipt-print-area,
            .receipt-print-area * {
              visibility: visible !important;
            }

            .receipt-print-area {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 80mm !important;
              min-height: auto !important;
              margin: 0 !important;
              padding: 7mm 5mm !important;
              background: white !important;
              color: #000 !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              font-family: Arial, Helvetica, sans-serif !important;
            }

            .receipt-screen-only {
              display: none !important;
            }

            .receipt-print-area img {
              max-width: 38mm !important;
              max-height: 20mm !important;
              object-fit: contain !important;
            }

            .receipt-dashed {
              border-top: 1px dashed #000 !important;
            }

            .receipt-solid {
              border-top: 1px solid #000 !important;
            }
          }

          @media screen {
            .receipt-print-area {
              width: 100%;
            }
          }
        `}
      </style>

      <div className="relative z-10 space-y-6">

        {/* SUCCESS MESSAGE */}

        <div className="receipt-screen-only text-center">

          <div className="w-14 h-14 rounded-full bg-green-500 mx-auto flex items-center justify-center shadow-sm">
            <FaCheck className="text-white text-xl" />
          </div>

          <h2 className="text-lg font-bold mt-2">
            Booking Confirmed!
          </h2>

          <p className="text-gray-400 text-xs">
            Your reservation is now being processed.
          </p>

        </div>

        {/* ================================================== */}
        {/* RECEIPT */}
        {/* ================================================== */}

        <div
          className="receipt-print-area bg-white mx-auto shadow-md border border-gray-200 rounded-xl overflow-hidden text-black"
          style={{
            maxWidth: '450px',
          }}
        >

          {/* RECEIPT HEADER */}

          <div className="px-6 pt-6 pb-4 text-center">

            <img
              src={logoImage}
              alt="Zai's Billiard Hall and Bar"
              className="mx-auto h-16 w-auto object-contain mb-2"
            />

            <h1 className="text-sm font-black uppercase">
              Zai's Billiard Hall and Bar
            </h1>

            <p className="text-[10px] text-gray-500 mt-1">
              Bayan-Bayanan Avenue, Marikina City, 1800
            </p>

            <p className="text-[10px] text-gray-500">
              Metro Manila, Philippines
            </p>

          </div>

          {/* BOOKING ID */}

          <div className="px-6 pb-5 text-center">

            <div className="receipt-dashed border-gray-300 pt-4">

              <p className="text-[12px] font-semibold text-gray-500">
                Booking ID
              </p>

              <p className="text-sm font-semibold text-black mt-1">
                {bookingReference}
              </p>

              <p className="text-[12px] text-gray-500 mt-1">
                Please present this reference at the counter.
              </p>

            </div>

          </div>

          {/* RECEIPT DETAILS */}

          <div className="px-6">

            <div className="receipt-dashed border-gray-300 pt-4 pb-4">

              <div className="flex justify-between text-[12px] mb-2">
                <span className="text-gray-500">
                  Date
                </span>

                <span className="font-semibold">
                  {formatReceiptDate(
                    reservation.reservation_date
                  )}
                </span>
              </div>

              <div className="flex justify-between text-[12px] mb-2">
                <span className="text-gray-500">
                  Table
                </span>

                <span className="font-semibold">
                  Table{' '}
                  {table?.table_number ||
                    '-'}
                </span>
              </div>

              <div className="flex justify-between text-[12px] mb-2">
                <span className="text-gray-500">
                  Time
                </span>

                <span className="font-semibold">
                  {formatTime(
                    reservation.start_time
                  )}{' '}
                  -{' '}
                  {formatTime(
                    reservation.end_time
                  )}
                </span>
              </div>

              <div className="flex justify-between text-[12px] mb-2">
                <span className="text-gray-500">
                  Duration
                </span>

                <span className="font-semibold">
                  {
                    tablePrice.durationLabel ||
                    '-'
                  }
                </span>
              </div>

              <div className="flex justify-between text-[12px]">
                <span className="text-gray-500">
                  Players
                </span>

                <span className="font-semibold">
                  {
                    reservation.num_players ||
                    1
                  }
                </span>
              </div>

            </div>

          </div>

          {/* CUSTOMER */}

          <div className="px-6">

            <div className="py-4 receipt-dashed border-gray-300">

              <p className="text-[11px] font-black uppercase tracking-wider mb-3">
                Customer
              </p>

              <div className="flex justify-between gap-3 text-[12px] mb-2">
                <span className="text-gray-500">
                  Name
                </span>

                <span className="font-semibold text-right">
                  {
                    customerName
                  }
                </span>
              </div>

              <div className="flex justify-between gap-3 text-[12px]">
                <span className="text-gray-500">
                  Email
                </span>

                <span className="font-semibold text-right break-all max-w-[55%]">
                  {
                    customerEmail
                  }
                </span>
              </div>

            </div>

          </div>

          {/* ORDER */}

          <div className="px-6">

            <div className="py-4 receipt-dashed border-gray-300">

              <p className="text-[11px] font-black uppercase tracking-wider mb-3">
                Order Details
              </p>

              {/* TABLE */}

              <div className="flex justify-between gap-3 text-[12px] mb-3">

                <div className="min-w-0">

                  <p className="text-[12px] font-bold text-black">
                    Billiard Table
                  </p>

                  <p className="text-[10px] text-gray-500">
                    Table{' '}
                    {
                      table?.table_number ||
                      '-'
                    }{' '}
                    ·{' '}
                    {
                      tablePrice.durationLabel ||
                      'Booking'
                    }
                  </p>

                </div>

                <span className="font-bold whitespace-nowrap">
                  ₱
                  {tablePrice.price.toFixed(
                    0
                  )}
                </span>

              </div>

              {/* FOOD / BEVERAGES */}

              {cart.map(
                (item) => {

                  const itemTotal =
                    Number(
                      item.price
                    ) *
                    Number(
                      item.qty
                    );

                  return (
                    <div
                      key={`${item.id}-${item.variant_id || 'normal'}`}
                      className="flex justify-between gap-3 text-[12px] mb-3"
                    >

                      <div className="min-w-0">

                        <p className="font-bold">
                          {
                            item.product_name
                          }
                        </p>

                        <p className="text-[10px] text-gray-500">
                          {item.variant_name &&
                            `${item.variant_name} · `}
                          ₱
                          {Number(
                            item.price
                          ).toFixed(
                            0
                          )}{' '}
                          ×{' '}
                          {
                            item.qty
                          }
                        </p>

                      </div>

                      <span className="font-bold whitespace-nowrap">
                        ₱
                        {itemTotal.toFixed(
                          0
                        )}
                      </span>

                    </div>
                  );
                }
              )}

            </div>

          </div>

          {/* TOTALS */}

          <div className="px-6">

            <div className="py-4 receipt-solid border-black">

              <div className="flex justify-between text-[12px] mb-2">
                <span>
                  Table Subtotal
                </span>

                <span>
                  ₱
                  {tablePrice.price.toFixed(
                    0
                  )}
                </span>
              </div>

              <div className="flex justify-between text-[12px] mb-3">
                <span>
                  Food & Beverages
                </span>

                <span>
                  ₱
                  {foodTotal.toFixed(
                    0
                  )}
                </span>
              </div>

              <div className="receipt-solid border-black pt-3">

                <div className="flex justify-between items-center">

                  <span className="text-sm font-semibold text-black">
                    Total
                  </span>

                  <span className="text-sm font-semibold text-black">
                    ₱
                    {reservationTotal.toFixed(
                      0
                    )}
                  </span>

                </div>

              </div>

            </div>

          </div>

          {/* BALANCE */}

          <div className="px-6">

            <div className="py-4 receipt-dashed border-gray-300">

              <div className="flex justify-between items-center">

                <div>

                  <p className="text-sm font-semibold text-black">
                    Balance Due
                  </p>

                  <p className="text-[12px] text-gray-500 mt-1">
                    Pay at the venue counter
                  </p>

                </div>

                <span className="text-sm font-semibold text-black">
                  ₱
                  {reservationTotal.toFixed(
                    0
                  )}
                </span>

              </div>

            </div>

          </div>

          {/* STATUS */}

          <div className="px-6">

            <div className="py-4 text-center">

              <p className="text-[12px] font-semibold">
                Reservation Status
              </p>

              <p className="text-sm font-semibold text-black uppercase mt-1">
                {reservation.status ||
                  'PENDING'}
              </p>

            </div>

          </div>

          {/* FOOTER */}

          <div className="px-6 pb-6 text-center">

            <div className="receipt-dashed border-gray-300 pt-4">

              <p className="text-[12px] font-bold">
                Thank you for choosing Zai's Billiard Hall and Bar!
              </p>

              <p className="text-[11px] text-gray-500 mt-1">
                Please arrive 10 minutes before your scheduled time.
              </p>

              <p className="text-[11px] text-gray-500">
                Bring a valid ID for verification.
              </p>

              <p className="text-[11px] text-gray-500">
                Cancellation must be made 12 hours in advance.
              </p>

            </div>

          </div>

        </div>

        {/* ================================================== */}
        {/* SCREEN BUTTONS */}
        {/* ================================================== */}

        <div className="receipt-screen-only flex justify-between">

          <button
            type="button"
            onClick={onBack}
            className="border border-gray-300 bg-white px-6 py-2 rounded-lg text-xs font-semibold cursor-pointer hover:bg-gray-50"
          >
            Back
          </button>

          <div className="flex gap-3">

            <button
              type="button"
              onClick={
                onViewReservation
              }
              className="bg-[#F1D684] px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer hover:bg-[#e8cb72]"
            >
              View Reservation
            </button>

            <button
              type="button"
              onClick={() =>
                window.print()
              }
              className="bg-[#204226] text-white px-6 py-2 rounded-lg text-xs font-semibold cursor-pointer hover:bg-[#18331e]"
            >
              Print Receipt
            </button>

          </div>

        </div>

      </div>
    </>
  );
};

// ============================================================
// MAIN BOOK TABLE
// ============================================================

const BookTable = () => {
  const {
    session,
    profile,
  } = useContext(
    SessionContext
  );

  const navigate =
    useNavigate();

  const [
    step,
    setStep,
  ] = useState(1);

  const [
    tables,
    setTables,
  ] = useState([]);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    confirmedReservation,
    setConfirmedReservation,
  ] = useState(null);

  const [
    booking,
    setBooking,
  ] = useState({
    table_id: null,
    date: '',
    start_time: '',
    end_time: '',
    num_players: 1,
    cart: [],
  });

  // ==========================================================
  // SESSION
  // ==========================================================

  useEffect(() => {
    if (!session) {
      navigate('/log-in');
    }
  }, [
    session,
    navigate,
  ]);

  // ==========================================================
  // FETCH TABLES
  // ==========================================================

  useEffect(() => {
    const fetchTables =
      async () => {
        const {
          data,
          error,
        } =
          await supabase
            .from('tables')
            .select('*')
            .eq(
              'is_active',
              true
            )
            .order(
              'table_number',
              {
                ascending:
                  true,
              }
            );

        if (error) {
          console.error(
            'TABLE FETCH ERROR:',
            error
          );

          alert(
            `Unable to load tables: ${error.message}`
          );

          return;
        }

        setTables(
          data || []
        );
      };

    fetchTables();
  }, []);

  // ==========================================================
  // CONFIRM RESERVATION
  // ==========================================================

  const handleConfirm =
    async () => {
      if (submitting) {
        return;
      }

      if (!session) {
        alert(
          'Please log in before making a reservation.'
        );

        navigate('/log-in');

        return;
      }

      if (!profile?.id) {
        alert(
          'Your customer profile could not be found. Please log in again.'
        );

        return;
      }

      setSubmitting(true);

      try {
        const cart =
          booking.cart || [];

        const table =
          tables.find(
            (item) =>
              item.id ===
              booking.table_id
          );

        if (!table) {
          alert(
            'Please select a table.'
          );

          return;
        }

        // ====================================================
        // VALIDATE DATE
        // ====================================================

        const todayString =
          getTodayString();

        if (
          booking.date <
          todayString
        ) {
          alert(
            'You cannot book a date in the past.'
          );

          return;
        }

        // ====================================================
        // VALIDATE STORE HOURS
        // ====================================================

        const hours =
          getStoreHours(
            booking.date
          );

        if (!hours) {
          alert(
            'The billiard hall is closed on Sundays.'
          );

          return;
        }

        // ====================================================
        // VALIDATE START
        // ====================================================

        if (
          !booking.start_time
        ) {
          alert(
            'Please select a start time.'
          );

          return;
        }

        const startMinutes =
          timeToMinutes(
            booking.start_time
          );

        if (
          startMinutes <
            hours.open ||
          startMinutes >=
            hours.close
        ) {
          alert(
            'The selected start time is outside store hours.'
          );

          return;
        }

        // ====================================================
        // VALIDATE END
        // ====================================================

        if (
          !booking.end_time
        ) {
          alert(
            'Please select an end time.'
          );

          return;
        }

        const endMinutes =
          getEndMinutes(
            booking.start_time,
            booking.end_time
          );

        if (
          endMinutes <=
          startMinutes
        ) {
          alert(
            'The end time must be after the start time.'
          );

          return;
        }

        if (
          endMinutes >
          hours.close
        ) {
          alert(
            'The selected booking extends beyond store hours.'
          );

          return;
        }

        // ====================================================
        // CALCULATE TABLE PRICE
        // ====================================================

        const tablePrice =
          calculateTablePrice(
            booking.start_time,
            booking.end_time,
            table
          );

        if (
          tablePrice.minutes <=
          0
        ) {
          alert(
            'Invalid booking duration.'
          );

          return;
        }

        if (
          tablePrice.minutes %
            30 !==
          0
        ) {
          alert(
            'Booking times must be in 30-minute increments.'
          );

          return;
        }

        const tableTotal =
          tablePrice.price;

        // ====================================================
        // FOOD TOTAL
        // ====================================================

        const foodTotal =
          cart.reduce(
            (
              sum,
              item
            ) =>
              sum +
              Number(
                item.price
              ) *
                Number(
                  item.qty
                ),
            0
          );

        const grandTotal =
          tableTotal +
          foodTotal;

        // ====================================================
        // CUSTOMER NAME
        // ====================================================

        const customerName =
          getProfileName(
            profile
          );

        // ====================================================
        // GENERATE OFFICIAL BOOKING ID
        // ====================================================
        //
        // IMPORTANT:
        // This is generated exactly once.
        //
        // Example:
        //
        // ZBHB-20260822-A7K3
        //
        // This value is then saved into the database and
        // used everywhere else.
        //
        // ====================================================

        const bookingReference =
          generateBookingReference(
            booking.date
          );

        // ====================================================
        // INSERT RESERVATION
        // ====================================================

        const {
          data,
          error,
        } =
          await supabase
            .from(
              RESERVATION_TABLE
            )
            .insert({
              booking_reference:
                bookingReference,

              customer_id:
                profile.id,

              table_id:
                booking.table_id,

              reservation_date:
                booking.date,

              start_time:
                booking.start_time,

              end_time:
                booking.end_time,

              num_players:
                Number(
                  booking.num_players
                ),

              pre_order:
                cart,

              total_amount:
                grandTotal,

              status:
                'pending',
            })
            .select()
            .single();

        if (error) {
          console.error(
            'RESERVATION ERROR:',
            error
          );

          alert(
            error.message
          );

          return;
        }

        // ====================================================
        // AUDIT LOG
        // ====================================================

        if (data) {
          const {
            error:
              auditError,
          } =
            await supabase
              .from(
                AUDIT_LOG_TABLE
              )
              .insert({
                user_id:
                  profile.id,

                action:
                  'CREATE_RESERVATION',

                table_name:
                  RESERVATION_TABLE,

                record_id:
                  data.id,

                details:
                  `${customerName} created booking ${bookingReference} for Table ${
                    table.table_number
                  } on ${
                    booking.date
                  } from ${
                    formatTime(
                      booking.start_time
                    )
                  } to ${
                    formatTime(
                      booking.end_time
                    )
                  } for ${
                    tablePrice.durationLabel
                  } at ₱${
                    grandTotal
                  }`,
              });

          if (auditError) {
            console.warn(
              'AUDIT LOG ERROR:',
              auditError
            );
          }

          // ==================================================
          // IMPORTANT
          // ==================================================
          //
          // Use the reservation returned from Supabase.
          // This guarantees that the receipt displays the
          // EXACT booking_reference that was saved.
          //
          // ==================================================

          setConfirmedReservation(
            data
          );

          setStep(4);
        }

      } catch (error) {
        console.error(
          'UNEXPECTED ERROR:',
          error
        );

        alert(
          'Something went wrong while creating the reservation.'
        );

      } finally {
        setSubmitting(
          false
        );
      }
    };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <MainLayouts>

      <main className="relative z-0 bg-[#FBFBFB] min-h-screen py-10 px-4">

        <div className="relative z-10 max-w-xl mx-auto">

          {step < 4 && (
            <StepIndicator
              currentStep={
                step
              }
            />
          )}

          {step === 1 && (
            <Step1
              tables={
                tables
              }
              booking={
                booking
              }
              setBooking={
                setBooking
              }
              profile={
                profile
              }
              onNext={() =>
                setStep(2)
              }
              onCancel={() =>
                navigate('/')
              }
            />
          )}

          {step === 2 && (
            <Step2
              booking={
                booking
              }
              setBooking={
                setBooking
              }
              onNext={() =>
                setStep(3)
              }
              onBack={() =>
                setStep(1)
              }
            />
          )}

          {step === 3 && (
            <Step3
              booking={
                booking
              }
              tables={
                tables
              }
              profile={
                profile
              }
              onBack={() =>
                setStep(2)
              }
              onConfirm={
                handleConfirm
              }
              submitting={
                submitting
              }
            />
          )}

          {step === 4 &&
            confirmedReservation && (
              <Receipt
                reservation={
                  confirmedReservation
                }
                profile={
                  profile
                }
                tables={
                  tables
                }
                onBack={() =>
                  navigate('/')
                }
                onViewReservation={() =>
                  navigate(
                    '/my-reservations'
                  )
                }
              />
            )}

        </div>

      </main>

    </MainLayouts>
  );
};

export default BookTable;