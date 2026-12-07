type ActivationOrbProps = {
  checking?: boolean;
  small?: boolean;
};

export default function ActivationOrb({ checking = false, small = false }: ActivationOrbProps) {
  return (
    <span
      className={`activation-orb${checking ? " is-checking" : ""}${small ? " is-small" : ""}`}
      aria-hidden="true"
    >
      <span className="orb-image" />
      <span className="orb-ring orb-ring-one" />
      <span className="orb-ring orb-ring-two" />
      <span className="orb-glint" />
    </span>
  );
}
