# Slim the maintained MITRE ATT&CK Enterprise STIX bundle for the workbench.
# Usage: jq -f scripts/slim-attack.jq enterprise-attack.json

([.objects[] | select(.type == "x-mitre-tactic")] | map({key: .id, value: {
  shortname: .x_mitre_shortname,
  name: .name,
  id: ((.external_references // []) | map(select(.source_name == "mitre-attack")) | .[0].external_id // null)
}}) | from_entries) as $tactics_by_id
|
([.objects[] | select(.type == "x-mitre-matrix" and .name == "Enterprise ATT&CK")][0].tactic_refs) as $tactic_refs
|
([ $tactic_refs[] | $tactics_by_id[.] | select(. != null) ]) as $tactics
|
([.objects[]
  | select(.type == "attack-pattern")
  | select(.revoked != true)
  | select((.x_mitre_deprecated // false) != true)
  | {
      id: ((.external_references // [])
            | map(select(.source_name == "mitre-attack"))
            | .[0].external_id),
      url: ((.external_references // [])
            | map(select(.source_name == "mitre-attack"))
            | .[0].url),
      name: .name,
      description: ((.description // "") | gsub("\\s+"; " ") | .[0:280]),
      tactics: [(.kill_chain_phases // [])[]
                 | select(.kill_chain_name == "mitre-attack")
                 | .phase_name],
      is_sub: (.x_mitre_is_subtechnique // false),
      platforms: (.x_mitre_platforms // [])
    }
  | select(.id != null)
] | sort_by(.id)) as $techs
|
{
  domain: "enterprise-attack",
  attackVersion: ([.objects[] | select(.type == "x-mitre-collection" and .name == "Enterprise ATT&CK")][0].x_mitre_version),
  fetched: (([.objects[] | select(.type == "x-mitre-collection" and .name == "Enterprise ATT&CK")][0].modified // "") as $modified
    | if ($modified | type) == "string" and ($modified | length) >= 10 then $modified[0:10] else (now | strftime("%Y-%m-%d")) end),
  tactics: $tactics,
  techniques: $techs
}
