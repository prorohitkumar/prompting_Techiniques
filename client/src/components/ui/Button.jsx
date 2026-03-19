export default function Button({ loading = false, ...props }) {
  return (
    <button
      type="submit"
      className={`px-4 py-2 cursor-pointer rounded bg-blue-600 text-white hover:bg-blue-700 font-semibold transition disabled:opacity-50`}
      disabled={loading}
      {...props}
    >
    </button>
  );
}
