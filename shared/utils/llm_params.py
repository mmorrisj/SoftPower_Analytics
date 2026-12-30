"""
Request settings that differ between model families.

GPT-5 and the o-series are reasoning models. On chat completions they

- reject `temperature` (anything but the default), `top_p` and the penalties
- reject `max_tokens`, and take `max_completion_tokens` instead
- count their hidden reasoning against that limit, so one sized for the visible answer can be
  used up before any text is written, and the reply comes back empty

Every call that sets a temperature or an output limit should go through `completion_params`.
scripts/llm_proxy.py runs on hosts without this package and carries its own copy;
tests/test_llm_params.py keeps the two in step.
"""
import os
import re
from typing import Any, Optional

# Matches plain names (gpt-5-nano), gateway names (openai/gpt-5, azure/o3-mini) and Azure
# deployment names that contain the model's (my-gpt5-nano).
_REASONING_MODEL = re.compile(r"gpt-?5|(?:^|[/_-])o[1-9](?:$|[_-])", re.IGNORECASE)

# Tokens allowed for hidden reasoning, on top of the limit the caller set for the answer.
# It is a ceiling: only tokens actually used are billed.
REASONING_HEADROOM = int(os.getenv("LLM_REASONING_HEADROOM", "16000"))


def is_reasoning_model(model: Optional[str]) -> bool:
    return bool(model and _REASONING_MODEL.search(model))


def completion_params(
    model: Optional[str],
    temperature: Optional[float] = None,
    max_tokens: Optional[int] = None,
    **sampling: Any,
) -> dict[str, Any]:
    """
    Keyword arguments for `chat.completions.create`, in the form this model accepts.

    Args:
        model: The model or deployment the request is really sent to, after any override
        temperature: Left out for reasoning models
        max_tokens: Limit on the visible answer
        **sampling: Other sampling settings, such as top_p. Left out for reasoning models
    """
    if is_reasoning_model(model):
        return {} if max_tokens is None else {"max_completion_tokens": max_tokens + REASONING_HEADROOM}
    params = dict(sampling)
    if temperature is not None:
        params["temperature"] = temperature
    if max_tokens is not None:
        params["max_tokens"] = max_tokens
    return params
