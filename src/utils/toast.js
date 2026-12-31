import { toast as hotToast } from "react-hot-toast";
import { triggerHaptic, triggerNotificationHaptic } from "./haptics";

/**
 * The only notification API used by the app.
 * Rendering and visual customization live in components/AppToaster.jsx;
 * this module only exposes react-hot-toast methods plus native feedback.
 */
const appToast = (message, options = {}) => {
  // Informational notification: communicate a neutral state without blocking.
  triggerHaptic("Light");
  return hotToast(message, options);
};

// Informational notification: communicate a neutral update or system status.
appToast.info = (message, options = {}) => {
  triggerHaptic("Light");
  return hotToast(message, options);
};

// Success notification: confirm that the requested action was completed.
appToast.success = (message, options = {}) => {
  triggerNotificationHaptic("Success");
  return hotToast.success(message, options);
};

// Error notification: explain that an operation failed or could not continue.
appToast.error = (message, options = {}) => {
  triggerNotificationHaptic("Error");
  return hotToast.error(message, options);
};

// Warning notification: draw attention to a condition that may need action.
appToast.warning = (message, options = {}) => {
  triggerNotificationHaptic("Warning");
  return hotToast(message, { icon: "⚠️", ...options });
};

// Loading notification: show progress for a short asynchronous operation.
appToast.loading = (message, options = {}) => hotToast.loading(message, options);

// Custom notification: preserve react-hot-toast options such as icon, id and duration.
appToast.show = (message, options = {}) => hotToast(message, options);

// Promise notification: expose the native react-hot-toast lifecycle helper.
appToast.promise = (...args) => hotToast.promise(...args);

// Remove one or all visible notifications.
appToast.dismiss = (toastId) => hotToast.dismiss(toastId);
appToast.remove = (toastId) => hotToast.remove(toastId);

// Compatibility alias for components that import the named `toast` export.
export const toast = appToast;
export default appToast;
