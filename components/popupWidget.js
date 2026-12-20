import { ChatCircleDotsIcon, CheckCircleIcon, EnvelopeSimpleOpenIcon, SpinnerGapIcon, XCircleIcon, XIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Disclosure, Transition } from "@headlessui/react";
import Link from "next/link";

const PopupWidget = () => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitSuccessful, isSubmitting },
  } = useForm({
    mode: "onTouched",
  });

  const [isSuccess, setIsSuccess] = useState(false);
  const [Message, setMessage] = useState("");

  const userName = useWatch({ control, name: "name", defaultValue: "Someone" });

  const onSubmit = async (data, e) => {
    console.log(data);
    await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(data, null, 2),
    })
      .then(async (response) => {
        let json = await response.json();
        if (json.success) {
          setIsSuccess(true);
          setMessage(json.message);
          e.target.reset();
          reset();
        } else {
          setIsSuccess(false);
          setMessage(json.message);
        }
      })
      .catch((error) => {
        setIsSuccess(false);
        setMessage("Client Error. Please check the console.log for more info");
        console.log(error);
      });
  };

  return (
    <div>
      <Link
        href="mailto:umacark@gmail.com"
        aria-label={t("Email_ark")}
        title={t("Email_ark")}
        className="fixed z-40 right-5 bottom-5 flex h-14 w-14 items-center justify-center rounded-full focus-visible:outline-offset-2 focus-visible:outline-themeColor text-sky-700 hover:text-sky-900 dark:text-sky-300 dark:hover:text-sky-100 transition-[color,transform] duration-150 ease-out motion-safe:active:scale-95"
      >
        <EnvelopeSimpleOpenIcon aria-hidden="true" weight="duotone" size={32} className="drop-shadow-[0_0_3px_white] dark:drop-shadow-[0_0_3px_black]" />
      </Link>

      {false && (
        <Disclosure>
          {({ open }) => (
            <>
              <Disclosure.Button className="fixed z-40 flex items-center justify-center site-icon-link text-sky-700 dark:text-sky-300 right-5 bottom-5 w-14 h-14">
                <span className="sr-only">Open Contact form Widget</span>
                <Transition
                  show={!open}
                  enter="transition duration-200 transform ease"
                  enterFrom="opacity-0 -rotate-45 scale-75"
                  leave="transition duration-100 transform ease"
                  leaveTo="opacity-0 -rotate-45"
                  className="absolute w-6 h-6">
                  <ChatCircleDotsIcon aria-hidden="true" weight="duotone" size={24} />{" "}
                </Transition>

                <Transition
                  show={open}
                  enter="transition duration-200 transform ease"
                  enterFrom="opacity-0 rotate-45 scale-75"
                  leave="transition duration-100 transform ease"
                  leaveTo="opacity-0 rotate-45"
                  className="absolute w-6 h-6">
                  <XIcon aria-hidden="true" size={24} />{" "}
                </Transition>
              </Disclosure.Button>
              <Transition
                className="fixed  z-50 bottom-[100px] top-0 right-0  left-0 sm:top-auto sm:right-5 sm:left-auto"
                enter="transition duration-200 transform ease"
                enterFrom="opacity-0 translate-y-5"
                leave="transition duration-200 transform ease"
                leaveTo="opacity-0 translate-y-5">
                <Disclosure.Panel className=" flex flex-col  overflow-hidden left-0 h-full w-full sm:w-[350px] min-h-[250px] sm:h-[600px] border border-gray-300 dark:border-gray-800 bg-white shadow-2xl rounded-md sm:max-h-[calc(100vh-120px)]">
                  <div className="flex flex-col items-center justify-center h-32 p-5 bg-themeColor">
                    <h3 className="text-lg text-white">How can we help?</h3>
                    <p className="text-white opacity-50">
                      We usually respond in a few hours
                    </p>
                  </div>
                  <div className="flex-grow h-full p-6 overflow-auto bg-gray-50 ">
                    {!isSubmitSuccessful && (
                      <form onSubmit={handleSubmit(onSubmit)} noValidate>
                        <input
                          type="hidden"
                          value="YOUR_ACCESS_KEY_HERE"
                          {...register("apikey")}
                        />
                        <input
                          type="hidden"
                          value={`${userName} sent a message from Nextly`}
                          {...register("subject")}
                        />
                        <input
                          type="hidden"
                          value="Nextly Template"
                          {...register("from_name")}
                        />
                        <input
                          type="checkbox"
                          className="hidden"
                          style={{ display: "none" }}
                          {...register("botcheck")}></input>

                        <div className="mb-4">
                          <label
                            htmlFor="full_name"
                            className="block mb-2 text-sm text-gray-600 dark:text-gray-400">
                            Full Name
                          </label>
                          <input
                            type="text"
                            id="full_name"
                            placeholder="John Doe"
                            {...register("name", {
                              required: "Full name is required",
                              maxLength: 80,
                            })}
                            className={`w-full px-3 py-2 text-gray-600 placeholder-gray-300 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring   ${errors.name
                              ? "border-red-600 focus:border-red-600 ring-red-100"
                              : "border-gray-300 focus:border-indigo-600 ring-indigo-100"
                              }`}
                          />
                          {errors.name && (
                            <div className="mt-1 text-sm text-red-400 invalid-feedback">
                              {errors.name.message}
                            </div>
                          )}
                        </div>

                        <div className="mb-4">
                          <label
                            htmlFor="email"
                            className="block mb-2 text-sm text-gray-600 dark:text-gray-400">
                            Email Address
                          </label>
                          <input
                            type="email"
                            id="email"
                            {...register("email", {
                              required: "Enter your email",
                              pattern: {
                                value: /^\S+@\S+$/i,
                                message: "Please enter a valid email",
                              },
                            })}
                            placeholder="you@company.com"
                            className={`w-full px-3 py-2 text-gray-600 placeholder-gray-300 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring   ${errors.email
                              ? "border-red-600 focus:border-red-600 ring-red-100"
                              : "border-gray-300 focus:border-indigo-600 ring-indigo-100"
                              }`}
                          />

                          {errors.email && (
                            <div className="mt-1 text-sm text-red-400 invalid-feedback">
                              {errors.email.message}
                            </div>
                          )}
                        </div>

                        <div className="mb-4">
                          <label
                            htmlFor="message"
                            className="block mb-2 text-sm text-gray-600 dark:text-gray-400">
                            Your Message
                          </label>

                          <textarea
                            rows="4"
                            id="message"
                            {...register("message", {
                              required: "Enter your Message",
                            })}
                            placeholder="Your Message"
                            className={`w-full px-3 py-2 text-gray-600 placeholder-gray-300 bg-white border border-gray-300 rounded-md h-28 focus:outline-none focus:ring   ${errors.message
                              ? "border-red-600 focus:border-red-600 ring-red-100"
                              : "border-gray-300 focus:border-indigo-600 ring-indigo-100"
                              }`}
                            required></textarea>
                          {errors.message && (
                            <div className="mt-1 text-sm text-red-400 invalid-feedback">
                              {errors.message.message}
                            </div>
                          )}
                        </div>
                        <div className="mb-3">
                          <button
                            type="submit"
                            className="w-full px-3 py-4 text-white bg-themeColor rounded-md hover:bg-themeColorLight focus:bg-themeColorLight focus:outline-none">
                            {isSubmitting ? (
                              <SpinnerGapIcon aria-hidden="true" className="w-5 h-5 mx-auto text-white animate-spin" />
                            ) : (
                              "Send Message"
                            )}
                          </button>
                        </div>
                        <p
                          className="text-xs text-center text-gray-400"
                          id="result">
                          <span>
                            Powered by{" "}
                            <a
                              href="https://Web3Forms.com"
                              className="text-gray-600"
                              target="_blank"
                              rel="noopener noreferrer">
                              Web3Forms
                            </a>
                          </span>
                        </p>
                      </form>
                    )}

                    {isSubmitSuccessful && isSuccess && (
                      <>
                        <div className="flex flex-col items-center justify-center h-full text-center text-white rounded-md">
                          <CheckCircleIcon aria-hidden="true" weight="duotone" size={60} className="text-green-300" />
                          <h3 className="py-5 text-xl text-green-500">
                            Message sent successfully
                          </h3>
                          <p className="text-gray-700 md:px-3">{Message}</p>
                          <button
                            className="mt-6 text-indigo-600 focus:outline-none"
                            onClick={() => reset()}>
                            Go back
                          </button>
                        </div>
                      </>
                    )}

                    {isSubmitSuccessful && !isSuccess && (
                      <div className="flex flex-col items-center justify-center h-full text-center text-white rounded-md">
                        <XCircleIcon aria-hidden="true" weight="duotone" size={60} className="text-red-400" />

                        <h3 className="text-xl text-red-400 py-7">
                          Oops, Something went wrong!
                        </h3>
                        <p className="text-gray-700 md:px-3">{Message}</p>
                        <button
                          className="mt-6 text-indigo-600 focus:outline-none"
                          onClick={() => reset()}>
                          Go back
                        </button>
                      </div>
                    )}
                  </div>
                </Disclosure.Panel>
              </Transition>
            </>
          )}
        </Disclosure>
      )}
    </div>
  );
}

export default PopupWidget;
