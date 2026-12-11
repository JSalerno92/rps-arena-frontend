export type Mode = "pve" | "pvp";
export type Gender = "male" | "female" | "other" | "unspecified";
export type Choice = "rock" | "paper" | "scissors";
export type Result = "player_one" | "player_two" | "draw";
export interface Avatar {
  id: string;
  emoji: string;
  label: string;
}
export interface PlayerInput {
  name: string;
  gender: Gender;
  avatar: string;
}
export interface Player extends PlayerInput {
  id: string;
  created_at: string;
  updated_at: string;
}
export interface CreateMatch {
  mode: Mode;
  player_one_id: string;
  player_two_id?: string;
}
export interface Match extends Omit<CreateMatch, "player_two_id"> {
  id: string;
  player_two_id: string | null;
  player_one_score: number;
  player_two_score: number;
  status: "in_progress" | "completed";
  winner: Result | null;
  created_at: string;
  completed_at: string | null;
}
export interface Moves {
  player_one_choice: Choice;
  player_two_choice?: Choice;
}
export interface Round extends Required<Moves> {
  id: string;
  match_id: string;
  round_number: number;
  result: Result;
  created_at: string;
}
export interface PlayOutput {
  round: Round;
  match: Match;
}

export interface StatisticsOutput {
  player_id: string;
  mode: Mode | null;
  total_matches: number;
  completed_matches: number;
  in_progress_matches: number;
  won_matches: number;
  lost_matches: number;
  win_percentage: number;
  won_rounds: number;
  lost_rounds: number;
  drawn_rounds: number;
  move_distribution: Record<string, number>;
}
