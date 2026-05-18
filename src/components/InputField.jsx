function InputField({ label, type = 'text', value, onChange, name, error, placeholder }) {
  return (
    <label className="field-group">
      <span>{label}</span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={error ? 'field-error' : ''}
      />
      {error && <small className="field-help">{error}</small>}
    </label>
  );
}

export default InputField;
